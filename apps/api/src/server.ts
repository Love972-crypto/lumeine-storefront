import type { FastifyInstance } from "fastify";

import { buildApp } from "./app.js";
import { loadConfig, type AppConfig } from "./config.js";

let app: FastifyInstance | null = null;
let config: AppConfig | null = null;
let shutdownPromise: Promise<void> | null = null;

const fallbackLog = (level: "info" | "error", event: string, error?: unknown): void => {
  const detail = error instanceof Error ? { errorName: error.name, errorMessage: error.message } : {};
  const line = JSON.stringify({
    level,
    event,
    service: "lumeine-api",
    timestamp: new Date().toISOString(),
    ...detail,
  });
  (level === "error" ? process.stderr : process.stdout).write(`${line}\n`);
};

const shutdown = (signal: NodeJS.Signals | "startup-failure"): Promise<void> => {
  if (shutdownPromise) return shutdownPromise;
  shutdownPromise = (async () => {
    const timeoutMs = config?.gracefulShutdownTimeoutMs ?? 10_000;
    const forceTimer = setTimeout(() => {
      fallbackLog("error", "api.shutdown.timeout");
      process.exit(1);
    }, timeoutMs);
    forceTimer.unref();
    try {
      if (app) {
        app.log.info({ event: "api.shutdown.started", signal }, "API shutdown started");
        await app.close();
        app.log.info({ event: "api.shutdown.completed", signal }, "API shutdown completed");
      }
    } catch (error) {
      process.exitCode = 1;
      if (app) app.log.error({ err: error, event: "api.shutdown.failed", signal });
      else fallbackLog("error", "api.shutdown.failed", error);
    } finally {
      clearTimeout(forceTimer);
    }
  })();
  return shutdownPromise;
};

process.once("SIGINT", () => void shutdown("SIGINT"));
process.once("SIGTERM", () => void shutdown("SIGTERM"));

try {
  config = loadConfig();
  app = await buildApp({ config, logger: config.logLevel !== "silent" });
  await app.listen({ host: config.host, port: config.port });
  app.log.info(
    {
      event: "api.started",
      host: config.host,
      port: config.port,
      serviceVersion: config.serviceVersion,
      releaseCommit: config.releaseCommit,
      storeDriver: config.storeDriver,
    },
    "LUMEINE API started",
  );
} catch (error) {
  process.exitCode = 1;
  if (app) app.log.error({ err: error, event: "api.startup.failed" });
  else fallbackLog("error", "api.startup.failed", error);
  await shutdown("startup-failure");
}
