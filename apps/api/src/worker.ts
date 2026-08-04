import { createServer, type Server } from "node:http";
import { timingSafeEqual } from "node:crypto";

import {
  createNotificationProvider,
  type NotificationProvider,
  OutboxProcessor,
} from "./adapters/notification.js";
import { loadConfig, type AppConfig } from "./config.js";
import { createRepository, type CommerceRepository } from "./repository.js";
import { DurableCommerceWorker } from "./worker-runtime.js";

let config: AppConfig | null = null;
let repository: CommerceRepository | null = null;
let worker: DurableCommerceWorker | null = null;
let notificationProvider: NotificationProvider | null = null;
let healthServer: Server | null = null;
let shutdownPromise: Promise<void> | null = null;

const log = (level: "info" | "error", event: string, detail: Record<string, unknown> = {}): void => {
  const target = level === "error" ? process.stderr : process.stdout;
  target.write(
    `${JSON.stringify({ level, event, service: "lumeine-worker", timestamp: new Date().toISOString(), ...detail })}\n`,
  );
};

const closeServer = (server: Server): Promise<void> =>
  new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });

const secretMatches = (provided: string | undefined, expected: string): boolean => {
  if (provided === undefined) return false;
  const left = Buffer.from(provided);
  const right = Buffer.from(expected);
  return left.length === right.length && timingSafeEqual(left, right);
};

const shutdown = (
  signal: NodeJS.Signals | "startup-failure" | "internal-request",
): Promise<void> => {
  if (shutdownPromise) return shutdownPromise;
  shutdownPromise = (async () => {
    const timeoutMs = config?.gracefulShutdownTimeoutMs ?? 10_000;
    const timeout = setTimeout(() => {
      log("error", "worker.shutdown.timeout", { signal });
      process.exit(1);
    }, timeoutMs);
    timeout.unref();
    try {
      log("info", "worker.shutdown.started", { signal });
      if (healthServer?.listening) await closeServer(healthServer);
      if (worker) await worker.stop();
      await notificationProvider?.close?.();
      if (repository) await repository.close();
      log("info", "worker.shutdown.completed", { signal });
    } catch (error) {
      process.exitCode = 1;
      log("error", "worker.shutdown.failed", {
        signal,
        errorName: error instanceof Error ? error.name : "UnknownError",
        errorMessage: error instanceof Error ? error.message : "Unknown shutdown failure",
      });
    } finally {
      clearTimeout(timeout);
    }
  })();
  return shutdownPromise;
};

process.once("SIGINT", () => void shutdown("SIGINT"));
process.once("SIGTERM", () => void shutdown("SIGTERM"));

try {
  config = loadConfig();
  repository = await createRepository(config);
  notificationProvider = createNotificationProvider(config);
  const outbox = new OutboxProcessor(repository, notificationProvider, () => new Date(), {
    staleClaimMinutes: config.staleClaimMinutes,
    maxAttempts: config.outboxMaxAttempts,
  });
  worker = new DurableCommerceWorker(repository, outbox, config);
  await worker.start();

  healthServer = createServer((request, response) => {
    const snapshot = worker?.snapshot();
    response.setHeader("content-type", "application/json; charset=utf-8");
    response.setHeader("cache-control", "no-store");
    if (request.method === "POST" && request.url === "/shutdown") {
      const provided = request.headers["x-internal-secret"];
      if (
        typeof provided !== "string" ||
        !config ||
        !secretMatches(provided, config.internalJobSecret)
      ) {
        response.statusCode = 401;
        response.end(JSON.stringify({ ok: false, code: "UNAUTHORIZED" }));
        return;
      }
      response.statusCode = 202;
      response.end(JSON.stringify({ ok: true, status: "stopping" }));
      setImmediate(() => void shutdown("internal-request"));
      return;
    }
    if (request.method !== "GET" || (request.url !== "/health" && request.url !== "/ready")) {
      response.statusCode = 404;
      response.end(JSON.stringify({ ok: false, code: "ROUTE_NOT_FOUND" }));
      return;
    }
    const ready = snapshot?.ready === true;
    response.statusCode = request.url === "/ready" && !ready ? 503 : 200;
    response.end(JSON.stringify({ ok: ready, data: snapshot }));
  });
  await new Promise<void>((resolve, reject) => {
    healthServer?.once("error", reject);
    healthServer?.listen(config?.workerHealthPort, "127.0.0.1", () => resolve());
  });
  log("info", "worker.started", {
    healthHost: "127.0.0.1",
    healthPort: config.workerHealthPort,
    serviceVersion: config.serviceVersion,
    releaseCommit: config.releaseCommit,
    storeDriver: config.storeDriver,
  });
} catch (error) {
  process.exitCode = 1;
  log("error", "worker.startup.failed", {
    errorName: error instanceof Error ? error.name : "UnknownError",
    errorMessage: error instanceof Error ? error.message : "Unknown startup failure",
  });
  await shutdown("startup-failure");
}
