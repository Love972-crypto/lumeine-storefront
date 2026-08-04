import { createHash } from "node:crypto";
import { spawn } from "node:child_process";
import { createConnection } from "node:net";
import { createWriteStream } from "node:fs";
import {
  copyFile,
  mkdir,
  readFile,
  stat,
  writeFile,
} from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import process from "node:process";

const root = path.resolve(import.meta.dirname, "..");
const requestedMode = process.env.DAY10_VERIFY_MODE;
const mode = requestedMode === undefined || requestedMode === "" ? "full" : requestedMode;
if (!new Set(["full", "quick"]).has(mode)) {
  throw new Error(
    `DAY10_VERIFY_MODE must be "full" or the explicitly requested "quick"; received ${JSON.stringify(mode)}`,
  );
}

const isFull = mode === "full";
const startedAt = new Date();
const timestamp = startedAt.toISOString().replaceAll(":", "-").replaceAll(".", "-");
const npmCli = process.env.npm_execpath;
if (!npmCli) {
  throw new Error("npm_execpath is unavailable. Run the canonical gate with `npm run verify:day10`.");
}

const sha256 = (value) => createHash("sha256").update(value).digest("hex");
const normaliseLog = (value) => value.replaceAll("\r\n", "\n");
const safeId = (value) => value.replaceAll(/[^a-z0-9-]+/giu, "-").replaceAll(/^-|-$/gu, "");
const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

const captured = [];
const services = [];
const activeCommandChildren = new Set();
let runRoot;
let logsRoot;
let reportPath;
let latestPath;
let interruptedSignal = null;
let infrastructure = null;
let mysqlAdminUrlForGate = null;

const commandText = (args) => `npm ${args.join(" ")}`;

async function runProcess(executable, args, options = {}) {
  const output = [];
  const errors = [];
  const child = spawn(executable, args, {
    cwd: options.cwd ?? root,
    env: { ...process.env, ...(options.env ?? {}) },
    windowsHide: true,
    stdio: ["ignore", "pipe", "pipe"],
  });
  activeCommandChildren.add(child);
  child.stdout.on("data", (chunk) => {
    const text = chunk.toString();
    output.push(text);
    if (options.echo !== false) process.stdout.write(text);
    options.log?.write(text);
  });
  child.stderr.on("data", (chunk) => {
    const text = chunk.toString();
    errors.push(text);
    if (options.echo !== false) process.stderr.write(text);
    options.log?.write(text);
  });
  let result;
  try {
    result = await new Promise((resolve, reject) => {
      child.once("error", reject);
      child.once("exit", (code, signal) => resolve({ code, signal }));
    });
  } finally {
    activeCommandChildren.delete(child);
  }
  return {
    ...result,
    stdout: normaliseLog(output.join("")),
    stderr: normaliseLog(errors.join("")),
  };
}

const runNpmProcess = (args, options = {}) =>
  runProcess(process.execPath, [npmCli, ...args], options);

async function git(args, { optional = false } = {}) {
  const result = await runProcess("git", args, { echo: false });
  if (result.code !== 0 && !optional) {
    throw new Error(`git ${args.join(" ")} failed: ${result.stderr.trim()}`);
  }
  return result.stdout.trim();
}

function parseVersion(value) {
  const match = String(value).trim().match(/^(\d+)\.(\d+)\.(\d+)/u);
  if (!match) throw new Error(`Invalid semantic version: ${value}`);
  return match.slice(1).map(Number);
}

function atLeast(actual, minimum) {
  for (let index = 0; index < 3; index += 1) {
    if (actual[index] > minimum[index]) return true;
    if (actual[index] < minimum[index]) return false;
  }
  return true;
}

async function preflight() {
  const nodeVersion = parseVersion(process.versions.node);
  if (nodeVersion[0] !== 22 || !atLeast(nodeVersion, [22, 23, 1])) {
    throw new Error(`Node >=22.23.1 <23 is required; running ${process.version}`);
  }
  const npmResult = await runNpmProcess(["--version"], { echo: false });
  if (npmResult.code !== 0) throw new Error(`Unable to read npm version: ${npmResult.stderr}`);
  const npmVersion = parseVersion(npmResult.stdout);
  if (npmVersion[0] !== 10 || !atLeast(npmVersion, [10, 9, 8])) {
    throw new Error(`npm >=10.9.8 <11 is required; running ${npmResult.stdout.trim()}`);
  }
  return { node: process.versions.node, npm: npmResult.stdout.trim() };
}

function tapCounts(output, gateId) {
  const matches = [...output.matchAll(/^# tests\s+(\d+)\s*$/gmu)];
  if (matches.length === 0) throw new Error(`${gateId} passed but emitted no exact TAP test count`);
  const take = (label) => {
    const values = [...output.matchAll(new RegExp(`^# ${label}\\s+(\\d+)\\s*$`, "gmu"))];
    return values.length > 0 ? Number(values.at(-1)[1]) : 0;
  };
  return {
    total: Number(matches.at(-1)[1]),
    passed: take("pass"),
    failed: take("fail"),
    skipped: take("skipped"),
    todo: take("todo"),
  };
}

function playwrightCounts(report) {
  const counts = { total: 0, passed: 0, failed: 0, skipped: 0, flaky: 0 };
  const visit = (suite) => {
    for (const spec of suite.specs ?? []) {
      for (const test of spec.tests ?? []) {
        counts.total += 1;
        const status = test.status ?? test.outcome;
        if (status === "expected" || status === "passed") counts.passed += 1;
        else if (status === "skipped") counts.skipped += 1;
        else if (status === "flaky") counts.flaky += 1;
        else counts.failed += 1;
      }
    }
    for (const child of suite.suites ?? []) visit(child);
  };
  for (const suite of report.suites ?? []) visit(suite);
  return counts;
}

async function runGate(definition) {
  if (interruptedSignal) throw new Error(`Verification interrupted by ${interruptedSignal}`);
  const gateStarted = new Date();
  const id = definition.id;
  const logPath = path.join(logsRoot, `${safeId(id)}.log`);
  const log = createWriteStream(logPath, { encoding: "utf8" });
  const gate = {
    id,
    label: definition.label,
    command: definition.display ?? commandText(definition.args),
    startedAt: gateStarted.toISOString(),
    status: "running",
    log: path.relative(root, logPath).replaceAll(path.sep, "/"),
  };
  captured.push(gate);
  process.stdout.write(`\n[Day10] ${id}: ${definition.label}\n`);
  try {
    const result = definition.custom
      ? await definition.custom(log)
      : await runNpmProcess(definition.args, { env: definition.env, log });
    if (result.code !== 0) {
      throw new Error(`${gate.command} failed (${result.signal ?? `exit ${result.code}`})`);
    }
    if (definition.after) gate.summary = await definition.after(result);
    gate.status = "passed";
    gate.exitCode = 0;
    return gate;
  } catch (error) {
    gate.status = "failed";
    gate.exitCode = 1;
    gate.error = error instanceof Error ? error.message : String(error);
    throw error;
  } finally {
    gate.completedAt = new Date().toISOString();
    gate.durationMs = new Date(gate.completedAt).getTime() - gateStarted.getTime();
    await new Promise((resolve) => log.end(resolve));
  }
}

async function tcpReachable(port) {
  return new Promise((resolve) => {
    const socket = createConnection({ host: "127.0.0.1", port });
    const finish = (value) => {
      socket.destroy();
      resolve(value);
    };
    socket.setTimeout(800);
    socket.once("connect", () => finish(true));
    socket.once("timeout", () => finish(false));
    socket.once("error", () => finish(false));
  });
}

async function httpReachable(url, timeoutMs = 1_500) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
    await response.body?.cancel();
    return response.ok;
  } catch {
    return false;
  }
}

const day10RuntimeRoot = path.resolve(root, "..", "lumeine-day10-runtime");
const expectedNativeMailpitDatabases = new Set([
  "/data/mailpit.db",
  path.join(day10RuntimeRoot, "mailpit.db").replaceAll("\\", "/").toLowerCase(),
]);

async function mailCaptureInfo({ restartDurabilityProven = false } = {}) {
  try {
    const response = await fetch("http://127.0.0.1:8025/api/v1/info", {
      signal: AbortSignal.timeout(1_500),
    });
    if (!response.ok) {
      await response.body?.cancel();
      return null;
    }
    const body = await response.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) return null;
    const fallback = body.Name === "LUMEINE local mail capture";
    const version = body.Version ?? body.version ?? null;
    const runtime = body.Runtime ?? body.runtime ?? null;
    const compatibility = body.Compatibility ?? body.compatibility ?? null;
    const persistenceConfigured = body.PersistenceConfigured ?? body.persistenceConfigured ?? null;
    const persistent = body.Persistent ?? body.persistent ?? null;
    const reportedDatabase = typeof body.Database === "string"
      ? body.Database.trim().replaceAll("\\", "/").toLowerCase()
      : "";
    const nativePersistenceConfigured = expectedNativeMailpitDatabases.has(reportedDatabase);
    const nativeMailpit =
      !fallback &&
      /^v?1\.30\.6(?:[-+].*)?$/u.test(String(version)) &&
      nativePersistenceConfigured &&
      Number.isInteger(body.DatabaseSize) &&
      body.DatabaseSize >= 0 &&
      Number.isInteger(body.Messages) &&
      Number.isInteger(body.Unread) &&
      body.RuntimeStats &&
      typeof body.RuntimeStats === "object" &&
      Number.isInteger(body.RuntimeStats.Uptime) &&
      Number.isInteger(body.RuntimeStats.SMTPAccepted) &&
      body.Tags &&
      typeof body.Tags === "object";
    const fallbackHealthy =
      runtime === "node" &&
      compatibility === "Mailpit API v1 subset" &&
      persistenceConfigured === true &&
      persistent === true;
    const valid = fallback ? fallbackHealthy : nativeMailpit;
    return {
      valid,
      providerKind: fallback
        ? "node-mailpit-api-compatible"
        : nativeMailpit
          ? "mailpit-v1.30.6"
          : "unknown-compatible-provider",
      engine: fallback ? body.Name : nativeMailpit ? "Mailpit" : "unreported-local-provider",
      version,
      runtime,
      compatibility: fallback ? compatibility : nativeMailpit ? "Mailpit API v1 (validated)" : null,
      persistenceConfigured: fallback ? persistenceConfigured : nativeMailpit ? nativePersistenceConfigured : null,
      persistent: fallback
        ? fallbackHealthy && restartDurabilityProven
        : nativeMailpit
          ? restartDurabilityProven
          : null,
      currentWritesDurable: fallback ? persistent === true : nativeMailpit ? nativePersistenceConfigured : null,
      restartDurabilityProven,
      database: fallback ? null : nativeMailpit ? body.Database : null,
    };
  } catch {
    return null;
  }
}

async function waitForMailCapture(expectedReady, timeoutMs = 20_000) {
  const deadline = Date.now() + timeoutMs;
  do {
    const info = await mailCaptureInfo();
    const smtpReady = await tcpReachable(1025);
    const httpReady = await httpReachable("http://127.0.0.1:8025/api/v1/info");
    const ready =
      smtpReady && httpReady && info?.valid === true;
    if ((expectedReady && ready) || (!expectedReady && !smtpReady && !httpReady)) return info;
    await wait(150);
  } while (Date.now() < deadline);
  throw new Error(`Mail capture did not become ${expectedReady ? "ready" : "stopped"} in time`);
}

async function listMailCaptureMessages() {
  const response = await fetch("http://127.0.0.1:8025/api/v1/messages", {
    signal: AbortSignal.timeout(2_000),
  });
  if (!response.ok) {
    await response.body?.cancel();
    throw new Error(`Mail capture list returned ${response.status}`);
  }
  const body = await response.json();
  if (!body || typeof body !== "object" || !Array.isArray(body.messages)) {
    throw new Error("Mail capture list returned an invalid envelope");
  }
  return body.messages;
}

async function waitForMailCaptureMessage(predicate, timeoutMs = 5_000) {
  const deadline = Date.now() + timeoutMs;
  do {
    const match = (await listMailCaptureMessages()).find(predicate);
    if (match) return match;
    await wait(100);
  } while (Date.now() < deadline);
  throw new Error("Mail capture persistence probe was not observable through the API");
}

async function proveMailCaptureRestartPersistence(provider, log) {
  const nonce = `${Date.now()}-${process.pid}`;
  const recipient = `day10-restart-${nonce}@example.test`;
  const subject = `LUMEINE mail persistence ${nonce}`;
  const { default: nodemailer } = await import("nodemailer");
  const transport = nodemailer.createTransport({
    host: "127.0.0.1",
    port: 1025,
    secure: false,
    connectionTimeout: 3_000,
  });
  try {
    await transport.sendMail({
      from: "LUMEINE Verification <verification@lumeine.local>",
      to: recipient,
      subject,
      text: "This local-only message proves Mailpit-compatible restart durability.",
    });
  } finally {
    transport.close();
  }
  const beforeRestart = await waitForMailCaptureMessage((message) =>
    message?.Subject === subject &&
    message.To?.some((address) => address?.Address === recipient),
  );
  if (typeof beforeRestart.ID !== "string" || beforeRestart.ID.length === 0) {
    throw new Error("Mail capture persistence probe has no stable message ID");
  }

  let restartMechanism;
  if (process.platform === "win32") {
    const serviceScript = path.join(root, "scripts", "day10-native-services.ps1");
    if (provider.providerKind === "node-mailpit-api-compatible") {
      const token = (await readFile(path.join(day10RuntimeRoot, "mailpit.shutdown-token"), "utf8")).trim();
      if (!token) throw new Error("Owned local mail-capture shutdown token is unavailable");
      const shutdown = await fetch("http://127.0.0.1:8025/api/v1/shutdown", {
        method: "POST",
        headers: { "x-day10-shutdown-token": token },
        signal: AbortSignal.timeout(3_000),
      });
      if (shutdown.status !== 202) {
        await shutdown.body?.cancel();
        throw new Error(`Owned local mail-capture shutdown returned ${shutdown.status}`);
      }
      await shutdown.body?.cancel();
      await waitForMailCapture(false);
      restartMechanism = "authenticated-fallback-restart";
    } else if (provider.providerKind === "mailpit-v1.30.6") {
      const stopped = await runProcess(
        "powershell.exe",
        ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", serviceScript, "StopMailCapture"],
        { log },
      );
      if (stopped.code !== 0) throw new Error("Tracked native Mailpit shutdown failed");
      await waitForMailCapture(false);
      restartMechanism = "tracked-native-restart";
    } else {
      throw new Error(`Unsupported Windows mail-capture provider ${provider.providerKind}`);
    }
    const started = await runProcess(
      "powershell.exe",
      ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", serviceScript, "Start"],
      { log, env: { DAY10_NODE_EXECUTABLE: process.execPath } },
    );
    if (started.code !== 0) throw new Error("Mail capture restart failed");
  } else {
    const composeState = await runProcess(
      "docker",
      ["compose", "ps", "--status", "running", "--services"],
      { echo: false, log },
    );
    if (composeState.code !== 0 || !composeState.stdout.split(/\r?\n/u).includes("mailpit")) {
      throw new Error("The validated Mailpit provider is not the owned Compose service");
    }
    const restarted = await runProcess("docker", ["compose", "restart", "mailpit"], { log });
    if (restarted.code !== 0) throw new Error("Compose Mailpit restart failed");
    restartMechanism = "compose-volume-restart";
  }

  const restartedProvider = await waitForMailCapture(true);
  if (restartedProvider?.providerKind !== provider.providerKind) {
    throw new Error(
      `Mail capture provider changed across restart (${provider.providerKind} -> ${restartedProvider?.providerKind ?? "unknown"})`,
    );
  }
  await waitForMailCaptureMessage((message) => message?.ID === beforeRestart.ID);
  return {
    messageId: beforeRestart.ID,
    providerKind: provider.providerKind,
    restartMechanism,
    survivedRestart: true,
  };
}

async function resolveLocalMysqlAdminUrl() {
  if (process.env.DAY10_MYSQL_ADMIN_URL) {
    const explicit = new URL(process.env.DAY10_MYSQL_ADMIN_URL);
    if (
      explicit.protocol !== "mysql:" ||
      !new Set(["127.0.0.1", "localhost", "::1", "[::1]"]).has(explicit.hostname) ||
      Number(explicit.port || 3306) !== 3307 ||
      decodeURIComponent(explicit.pathname) !== "/mysql"
    ) {
      throw new Error("DAY10_MYSQL_ADMIN_URL must target only loopback:3307/mysql");
    }
  }
  const candidates = [
    process.env.DAY10_MYSQL_ADMIN_URL,
    "mysql://root@127.0.0.1:3307/mysql",
    "mysql://root:lumeine_root_local_only@127.0.0.1:3307/mysql",
  ].filter((value, index, values) => value && values.indexOf(value) === index);
  const mysql = await import("mysql2/promise");
  for (const candidate of candidates) {
    let connection;
    try {
      const parsed = new URL(candidate);
      if (
        parsed.protocol !== "mysql:" ||
        !new Set(["127.0.0.1", "localhost", "::1", "[::1]"]).has(parsed.hostname) ||
        Number(parsed.port || 3306) !== 3307 ||
        decodeURIComponent(parsed.pathname) !== "/mysql"
      ) {
        throw new Error("DAY10_MYSQL_ADMIN_URL must target only loopback:3307/mysql");
      }
      connection = await mysql.default.createConnection({
        host: parsed.hostname,
        port: Number(parsed.port),
        user: decodeURIComponent(parsed.username),
        password: decodeURIComponent(parsed.password),
        database: "mysql",
        connectTimeout: 1_500,
      });
      await connection.query("SELECT 1 AS ready");
      return candidate;
    } catch {
      // The next guarded local credential profile may be the selected runtime.
    } finally {
      await connection?.end().catch(() => undefined);
    }
  }
  return null;
}

async function ensureInfrastructure(log) {
  const before = {
    mysql: await tcpReachable(3307),
    mailpitSmtp: await tcpReachable(1025),
    mailpitHttp: await httpReachable("http://127.0.0.1:8025/api/v1/info"),
    mailCapture: await mailCaptureInfo(),
  };
  const ready = (state) =>
    state.mysql && state.mailpitSmtp && state.mailpitHttp && state.mailCapture?.valid === true;
  let bootstrap = "not-needed";
  if (!ready(before)) {
    if (process.platform === "win32") {
      bootstrap = "native-windows-fallback";
      const result = await runProcess(
        "powershell.exe",
        ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", path.join(root, "scripts", "day10-native-services.ps1"), "Start"],
        { log, env: { DAY10_NODE_EXECUTABLE: process.execPath } },
      );
      if (result.code !== 0) throw new Error("Native MySQL/Mailpit bootstrap failed");
    } else {
      bootstrap = "docker-compose";
      const result = await runProcess("docker", ["compose", "up", "-d", "mysql", "mailpit"], { log });
      if (result.code !== 0) throw new Error("Docker MySQL/Mailpit bootstrap failed");
    }
  }
  const deadline = Date.now() + 45_000;
  let after;
  do {
    mysqlAdminUrlForGate = await resolveLocalMysqlAdminUrl();
    after = {
      mysql: Boolean(mysqlAdminUrlForGate) && await tcpReachable(3307),
      mailpitSmtp: await tcpReachable(1025),
      mailpitHttp: await httpReachable("http://127.0.0.1:8025/api/v1/info"),
      mailCapture: await mailCaptureInfo(),
    };
    if (ready(after)) break;
    await wait(350);
  } while (Date.now() < deadline);
  if (!ready(after)) {
    throw new Error(`Local infrastructure is not ready: ${JSON.stringify(after)}`);
  }
  const mailCapturePersistence = await proveMailCaptureRestartPersistence(after.mailCapture, log);
  mysqlAdminUrlForGate = await resolveLocalMysqlAdminUrl();
  after = {
    mysql: Boolean(mysqlAdminUrlForGate) && await tcpReachable(3307),
    mailpitSmtp: await tcpReachable(1025),
    mailpitHttp: await httpReachable("http://127.0.0.1:8025/api/v1/info"),
    mailCapture: await mailCaptureInfo({ restartDurabilityProven: true }),
  };
  if (!ready(after) || after.mailCapture?.persistent !== true) {
    throw new Error(`Local infrastructure lost persistence/readiness after restart: ${JSON.stringify(after)}`);
  }
  infrastructure = {
    before,
    after,
    bootstrap,
    mailCapturePersistence,
    lifecycle: "persistent local dependency; verifier never stops a service it did not exclusively own",
    mysqlAdminAuthentication: mysqlAdminUrlForGate ? "verified-and-redacted" : "unavailable",
  };
  return { code: 0, stdout: JSON.stringify(infrastructure), stderr: "" };
}

const browserServiceDefinitions = [
  {
    id: "storefront",
    url: "http://127.0.0.1:3000/",
    port: 3000,
    args: ["run", "dev:storefront"],
  },
  {
    id: "admin",
    url: "http://127.0.0.1:3001/",
    port: 3001,
    args: ["run", "dev", "--workspace", "@lumeine/admin"],
    env: { NEXT_PUBLIC_API_URL: "http://127.0.0.1:4000/v1" },
  },
  {
    id: "api",
    url: "http://127.0.0.1:4000/v1/health",
    port: 4000,
    args: ["run", "dev", "--workspace", "@lumeine/api"],
    env: {
      NODE_ENV: "development",
      HOST: "127.0.0.1",
      PORT: "4000",
      STORE_DRIVER: "memory",
      CORS_ORIGINS: "http://127.0.0.1:3000,http://127.0.0.1:3001",
      MEDIA_ORIGIN: "http://127.0.0.1:3000",
      COOKIE_SECRET: "day10-browser-cookie-secret-32-characters",
      ADMIN_DATA_ENCRYPTION_KEY: "day10-browser-encryption-key-32-characters",
      INTERNAL_JOB_SECRET: "day10-browser-internal-secret-32-characters",
      ADMIN_BOOTSTRAP_PASSWORD: "Day10Browser!123",
      PAYMENT_DRIVER: "mock",
      SHIPPING_DRIVER: "mock",
      EMAIL_DRIVER: "memory",
      SHIPMENT_CREATION_ENABLED: "false",
      LOG_LEVEL: "error",
    },
  },
];

async function startBrowserServices(log) {
  for (const definition of browserServiceDefinitions) {
    if (await httpReachable(definition.url)) {
      services.push({
        id: definition.id,
        url: definition.url,
        port: definition.port,
        ownership: "external-reused",
        status: "running-external",
        process: null,
      });
      continue;
    }
    const serviceLogPath = path.join(logsRoot, `service-${definition.id}.log`);
    const serviceLog = createWriteStream(serviceLogPath, { encoding: "utf8" });
    const child = spawn(process.execPath, [npmCli, ...definition.args], {
      cwd: root,
      env: { ...process.env, ...(definition.env ?? {}) },
      windowsHide: true,
      detached: process.platform !== "win32",
      stdio: ["ignore", "pipe", "pipe"],
    });
    child.stdout.pipe(serviceLog);
    child.stderr.pipe(serviceLog);
    const record = {
      id: definition.id,
      url: definition.url,
      port: definition.port,
      ownership: "verifier",
      status: "running",
      pid: child.pid,
      process: child,
      logStream: serviceLog,
      log: path.relative(root, serviceLogPath).replaceAll(path.sep, "/"),
    };
    services.push(record);
    const deadline = Date.now() + 120_000;
    while (Date.now() < deadline) {
      if (child.exitCode !== null) {
        throw new Error(`${definition.id} exited before readiness (exit ${child.exitCode})`);
      }
      if (await httpReachable(definition.url, 2_000)) break;
      await wait(500);
    }
    if (!(await httpReachable(definition.url, 2_000))) {
      throw new Error(`${definition.id} did not become ready at ${definition.url}`);
    }
    log.write(`${definition.id} ready at ${definition.url} (pid ${child.pid})\n`);
  }
  return {
    code: 0,
    stdout: JSON.stringify(
      services.map(({ id, url, ownership, pid }) => ({ id, url, ownership, pid: pid ?? null })),
    ),
    stderr: "",
  };
}

async function startProductionStorefront(log) {
  const definition = {
    id: "storefront-production",
    url: "http://127.0.0.1:3100/",
    port: 3100,
    args: ["run", "start", "--", "-p", "3100", "-H", "127.0.0.1"],
  };
  if (await tcpReachable(definition.port)) {
    throw new Error(
      "Production performance port 3100 is already occupied; refusing to benchmark an unowned or stale build",
    );
  }
  const serviceLogPath = path.join(logsRoot, "service-storefront-production.log");
  const serviceLog = createWriteStream(serviceLogPath, { encoding: "utf8" });
  const child = spawn(process.execPath, [npmCli, ...definition.args], {
    cwd: root,
    env: process.env,
    windowsHide: true,
    detached: process.platform !== "win32",
    stdio: ["ignore", "pipe", "pipe"],
  });
  child.stdout.pipe(serviceLog);
  child.stderr.pipe(serviceLog);
  const record = {
    id: definition.id,
    url: definition.url,
    port: definition.port,
    ownership: "verifier",
    status: "running",
    pid: child.pid,
    process: child,
    logStream: serviceLog,
    log: path.relative(root, serviceLogPath).replaceAll(path.sep, "/"),
    profile: "production-build-performance",
  };
  services.push(record);
  const deadline = Date.now() + 90_000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      throw new Error(`Production storefront exited before readiness (exit ${child.exitCode})`);
    }
    if (await httpReachable(definition.url, 2_000)) break;
    await wait(400);
  }
  if (!(await httpReachable(definition.url, 2_000))) {
    throw new Error(`Production storefront did not become ready at ${definition.url}`);
  }
  const shellResponse = await fetch(definition.url, { signal: AbortSignal.timeout(10_000) });
  if (!shellResponse.ok) {
    throw new Error(`Production storefront shell returned HTTP ${shellResponse.status}`);
  }
  const shell = await shellResponse.text();
  const assetPaths = [
    ...new Set(
      [...shell.matchAll(/\b(?:src|href)=["']([^"']*(?:\/assets\/|\/_next\/static\/)[^"']+)["']/giu)].map(
        (match) => match[1],
      ),
    ),
  ];
  if (assetPaths.length === 0) {
    throw new Error("Production storefront shell referenced zero compiled assets");
  }
  for (const assetPath of assetPaths) {
    const assetUrl = new URL(assetPath, definition.url);
    const assetResponse = await fetch(assetUrl, { signal: AbortSignal.timeout(10_000) });
    if (!assetResponse.ok) {
      throw new Error(`Production asset probe failed: ${assetUrl.href} returned HTTP ${assetResponse.status}`);
    }
    // Drain each response so the production server completes its stream and
    // does not report a false "Premature close" error in closure evidence.
    await assetResponse.arrayBuffer();
  }
  log.write(
    `Owned production storefront ready at ${definition.url} (pid ${child.pid}); ${assetPaths.length} compiled assets returned HTTP 2xx\n`,
  );
  return {
    code: 0,
    stdout: JSON.stringify({ id: definition.id, url: definition.url, pid: child.pid, assetCount: assetPaths.length }),
    stderr: "",
    summary: {
      id: definition.id,
      url: definition.url,
      pid: child.pid,
      ownership: "verifier",
      assetCount: assetPaths.length,
    },
  };
}

async function stopProcessTree(child) {
  if (!child || child.exitCode !== null || !child.pid) return;
  if (process.platform === "win32") {
    await runProcess("taskkill.exe", ["/PID", String(child.pid), "/T", "/F"], { echo: false });
  } else {
    try {
      process.kill(-child.pid, "SIGTERM");
    } catch {
      child.kill("SIGTERM");
    }
  }
}

async function closeServiceLog(service) {
  if (!service.logStream) return;
  const stream = service.logStream;
  service.logStream = null;
  if (!stream.writableEnded && !stream.destroyed) {
    await new Promise((resolve) => stream.end(resolve));
  }
}

async function stopOwnedDevelopmentBrowserServices(log) {
  const stopped = [];
  for (const service of services.toReversed()) {
    if (service.ownership !== "verifier" || service.id === "storefront-production" || service.status === "stopped") {
      continue;
    }
    await stopProcessTree(service.process);
    await closeServiceLog(service);
    const deadline = Date.now() + 15_000;
    while (service.port && (await tcpReachable(service.port)) && Date.now() < deadline) await wait(200);
    if (service.port && (await tcpReachable(service.port))) {
      throw new Error(`${service.id} still owns or conflicts on port ${service.port} after verifier shutdown`);
    }
    service.status = "stopped";
    service.stoppedAt = new Date().toISOString();
    stopped.push({ id: service.id, port: service.port, pid: service.pid });
  }
  log.write(`${JSON.stringify({ stopped }, null, 2)}\n`);
  return { code: 0, stdout: JSON.stringify({ stopped }), stderr: "", summary: { stopped } };
}

async function stopOwnedBrowserServices() {
  for (const service of services.toReversed()) {
    if (service.ownership === "verifier" && service.status !== "stopped") {
      await stopProcessTree(service.process);
      service.status = "stopped";
      service.stoppedAt = new Date().toISOString();
    }
    await closeServiceLog(service);
  }
}

async function secretScan() {
  const trackedRaw = await runProcess("git", ["ls-files", "-co", "--exclude-standard", "-z"], { echo: false });
  if (trackedRaw.code !== 0) throw new Error("Unable to enumerate tracked files for secret scan");
  const tracked = trackedRaw.stdout.split("\0").filter(Boolean);
  const patterns = [
    { name: "private-key", expression: /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/u },
    { name: "aws-access-key", expression: /AKIA[0-9A-Z]{16}/u },
    { name: "github-token", expression: /gh[psuro]_[A-Za-z0-9_]{36,}/u },
    { name: "stripe-live-secret", expression: /sk_live_[A-Za-z0-9]{16,}/u },
    { name: "razorpay-live-key", expression: /rzp_live_[A-Za-z0-9]{8,}/u },
  ];
  const findings = [];
  let scannedFiles = 0;
  for (const relative of tracked.filter((entry) => !isGeneratedEvidence(entry))) {
    const absolute = path.join(root, relative);
    let detail;
    try {
      detail = await stat(absolute);
    } catch {
      continue;
    }
    if (!detail.isFile() || detail.size > 2_000_000) continue;
    let source;
    try {
      source = await readFile(absolute, "utf8");
    } catch {
      continue;
    }
    if (source.includes("\u0000")) continue;
    scannedFiles += 1;
    for (const pattern of patterns) {
      if (pattern.expression.test(source)) findings.push({ file: relative.replaceAll(path.sep, "/"), type: pattern.name });
    }
  }
  if (findings.length > 0) throw new Error(`High-confidence secret scan findings: ${JSON.stringify(findings)}`);
  return { scannedFiles, findingCount: 0, patterns: patterns.map(({ name }) => name) };
}

function isGeneratedEvidence(relative) {
  const normalized = relative.replaceAll(path.sep, "/");
  return (
    normalized.startsWith("docs/evidence/day10/runs/") ||
    normalized === "docs/evidence/day10/verification-latest.json" ||
    normalized.startsWith("docs/evidence/day10/playwright-artifacts/") ||
    normalized.startsWith("docs/evidence/day10/playwright-report/") ||
    normalized.startsWith("docs/evidence/day10/mysql/") ||
    (normalized.startsWith("docs/evidence/day10/generated/") && !normalized.endsWith("/.gitkeep")) ||
    (normalized.startsWith("docs/evidence/day10/screenshots/") && !normalized.endsWith("/.gitkeep"))
  );
}

async function candidateSourceFingerprint() {
  const listed = await runProcess(
    "git",
    ["ls-files", "-co", "--exclude-standard", "-z"],
    { echo: false },
  );
  if (listed.code !== 0) throw new Error("Unable to enumerate candidate source files");
  const files = listed.stdout
    .split("\0")
    .filter(Boolean)
    .filter((relative) => !isGeneratedEvidence(relative))
    .sort();
  const hash = createHash("sha256");
  for (const relative of files) {
    const absolute = path.join(root, relative);
    let detail;
    try {
      detail = await stat(absolute);
    } catch {
      continue;
    }
    if (!detail.isFile()) continue;
    hash.update(relative.replaceAll(path.sep, "/"));
    hash.update("\0");
    hash.update(sha256(await readFile(absolute)));
    hash.update("\0");
  }
  return { fileCount: files.length, sha256: hash.digest("hex") };
}

async function collectGitState() {
  const commit = await git(["rev-parse", "HEAD"]);
  const branch = await git(["branch", "--show-current"], { optional: true });
  const status = await git(["status", "--porcelain=v1", "--untracked-files=all"]);
  const diff = await git(["diff", "--binary", "HEAD"], { optional: true });
  const untrackedRaw = await runProcess(
    "git",
    ["ls-files", "--others", "--exclude-standard", "-z"],
    { echo: false },
  );
  if (untrackedRaw.code !== 0) throw new Error("Unable to enumerate untracked files");
  const untrackedFiles = untrackedRaw.stdout.split("\0").filter(Boolean).sort();
  const untrackedDigest = createHash("sha256");
  for (const relative of untrackedFiles) {
    const bytes = await readFile(path.join(root, relative));
    untrackedDigest.update(relative.replaceAll(path.sep, "/"));
    untrackedDigest.update("\0");
    untrackedDigest.update(sha256(bytes));
    untrackedDigest.update("\0");
  }
  const sourceFingerprint = await candidateSourceFingerprint();
  return {
    commit,
    shortCommit: commit.slice(0, 12),
    branch: branch || "detached",
    dirty: status.length > 0,
    changedPathCount: status ? status.split(/\r?\n/u).length : 0,
    statusSha256: sha256(status),
    trackedDiffSha256: sha256(diff),
    untrackedFileCount: untrackedFiles.length,
    untrackedContentSha256: untrackedDigest.digest("hex"),
    sourceFingerprint,
  };
}

async function readJson(relative) {
  return JSON.parse(await readFile(path.join(root, relative), "utf8"));
}

async function writeReport(report) {
  await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`, "utf8");
  await copyFile(reportPath, latestPath);
}

async function main() {
  const tools = await preflight();
  const gitState = await collectGitState();
  runRoot = path.join(root, "docs", "evidence", "day10", "runs", `${timestamp}-${gitState.shortCommit}`);
  logsRoot = path.join(runRoot, "logs");
  reportPath = path.join(runRoot, "verification.json");
  latestPath = path.join(root, "docs", "evidence", "day10", "verification-latest.json");
  await mkdir(logsRoot, { recursive: true });

  const report = {
    schemaVersion: 1,
    gate: "lumeine-day10",
    mode,
    status: "running",
    automatedCandidatePassed: false,
    finalClosureEligible: false,
    physicalIphoneProof: {
      required: true,
      verifiedByThisCommand: false,
      status: "manual-user-acceptance-required",
      note: "Playwright WebKit is automation coverage, not physical iPhone Safari proof.",
    },
    startedAt: startedAt.toISOString(),
    repository: gitState,
    tools: {
      ...tools,
      platform: process.platform,
      architecture: process.arch,
      osRelease: os.release(),
      cpuCount: os.cpus().length,
    },
    infrastructure: null,
    browserServices: [],
    gates: captured,
    totals: null,
    evidencePath: path.relative(root, reportPath).replaceAll(path.sep, "/"),
  };
  await writeReport(report);

  const tapAfter = (id) => async (result) => tapCounts(`${result.stdout}\n${result.stderr}`, id);
  const staticGates = [
    { id: "environment", label: "canonical environment contract", args: ["run", "verify:environment"] },
    {
      id: "diff-check",
      label: "patch whitespace integrity",
      display: "git diff --check",
      custom: async (log) => runProcess("git", ["diff", "--check"], { log }),
    },
    {
      id: "secret-scan",
      label: "tracked high-confidence secret scan",
      display: "internal tracked-file secret scan",
      custom: async (log) => {
        const summary = await secretScan();
        log.write(`${JSON.stringify(summary, null, 2)}\n`);
        return { code: 0, stdout: JSON.stringify(summary), stderr: "", summary };
      },
      after: async (result) => result.summary,
    },
    { id: "lint", label: "zero-warning lint", args: ["run", "lint"] },
    { id: "typecheck", label: "all TypeScript projects", args: ["run", "typecheck"] },
    { id: "build", label: "contracts, database, storefront, admin and API builds", args: ["run", "build:all"] },
    { id: "contracts", label: "contract/OpenAPI/RBAC tests", args: ["run", "test:contracts"], after: tapAfter("contracts") },
    { id: "database", label: "database schema and seed-plan tests", args: ["run", "test:database"], after: tapAfter("database") },
    { id: "api", label: "API domain/security/provider/worker tests", args: ["run", "test:api"], after: tapAfter("api") },
    { id: "storefront", label: "rendered storefront route tests", args: ["run", "test:storefront"], after: tapAfter("storefront") },
    {
      id: "mail-capture-harness",
      label: "policy-safe local SMTP capture persistence and Mailpit API compatibility",
      args: ["run", "test:mail-capture"],
      after: tapAfter("mail-capture-harness"),
    },
    {
      id: "catalogue-media",
      label: "catalogue, media mapping and contact sheets",
      args: ["run", "evidence:catalogue"],
      after: async () => {
        const evidence = await readJson("docs/evidence/day10/generated/catalogue-media-report.json");
        return { counts: evidence.counts, catalogueSourceSha256: evidence.catalogueSourceSha256 };
      },
    },
    {
      id: "dependency-audit",
      label: "complete npm dependency audit",
      args: ["audit", "--audit-level=low", "--json"],
      after: async (result) => {
        const audit = JSON.parse(result.stdout);
        const vulnerabilities = audit.metadata?.vulnerabilities ?? {};
        if (Object.values(vulnerabilities).some((count) => Number(count) > 0)) {
          throw new Error(`npm audit reported vulnerabilities: ${JSON.stringify(vulnerabilities)}`);
        }
        return { vulnerabilities, dependencies: audit.metadata?.dependencies ?? null };
      },
    },
  ];

  for (const gate of staticGates) {
    await runGate(gate);
    await writeReport(report);
  }

  if (isFull) {
    await runGate({
      id: "local-infrastructure",
      label: "guarded MySQL 8.4 and disclosed Mailpit-compatible inbox readiness",
      display: "guarded local infrastructure readiness",
      custom: ensureInfrastructure,
      after: async () => infrastructure,
    });
    report.infrastructure = infrastructure;
    await writeReport(report);

    await runGate({
      id: "mysql",
      label: "clean/repeat migration, double seed, repository races and backup/restore",
      args: ["run", "verify:mysql"],
      env: { DAY10_MYSQL_ADMIN_URL: mysqlAdminUrlForGate },
      after: tapAfter("mysql"),
    });
    await writeReport(report);
    await runGate({
      id: "mailpit",
      label: "real local SMTP notification rendering through the active capture provider",
      args: ["run", "test:mailpit"],
      after: tapAfter("mailpit"),
    });
    await writeReport(report);
  }

  await runGate({
    id: "browser-services",
    label: "storefront, admin and API readiness",
    display: "managed browser-test service readiness",
    custom: startBrowserServices,
    after: async () => ({
      services: services.map(({ id, url, port, ownership, pid, log, status }) => ({
        id,
        url,
        port: port ?? null,
        ownership,
        pid: pid ?? null,
        log: log ?? null,
        status: status ?? null,
      })),
    }),
  });
  report.browserServices = services.map(({ id, url, port, ownership, pid, log, status }) => ({
    id,
    url,
    port: port ?? null,
    ownership,
    pid: pid ?? null,
    log: log ?? null,
    status: status ?? null,
  }));
  await writeReport(report);

  const playwrightArgs = isFull ? ["run", "test:e2e"] : ["run", "test:e2e:smoke"];
  await runGate({
    id: isFull ? "browser-matrix" : "browser-smoke",
    label: isFull ? "complete Playwright browser/device matrix" : "explicit quick-mode Chromium smoke",
    args: playwrightArgs,
    after: async () => {
      const browserReport = await readJson("docs/evidence/day10/playwright-report/results.json");
      const counts = playwrightCounts(browserReport);
      if (counts.total === 0) throw new Error("Playwright emitted zero test results");
      if (counts.failed > 0 || counts.flaky > 0) {
        throw new Error(`Playwright result is not stable: ${JSON.stringify(counts)}`);
      }
      return counts;
    },
  });
  await writeReport(report);

  if (isFull) {
    await runGate({
      id: "visual-evidence",
      label: "desktop/mobile/tablet/admin screenshot evidence",
      args: ["run", "evidence:capture"],
      after: async () => {
        const manifest = await readJson("docs/evidence/day10/screenshots/manifest.json");
        if (manifest.issueCount !== 0) throw new Error(`Screenshot manifest contains ${manifest.issueCount} issues`);
        return { captures: manifest.captures?.length ?? 0, issueCount: manifest.issueCount };
      },
    });
    await writeReport(report);
    await runGate({
      id: "browser-services-shutdown",
      label: "verifier-owned development services stopped before production benchmarking",
      display: "managed development service shutdown and port release",
      custom: stopOwnedDevelopmentBrowserServices,
      after: async (result) => result.summary,
    });
    report.browserServices = services.map(({ id, url, port, ownership, pid, log, status, stoppedAt }) => ({
      id,
      url,
      port: port ?? null,
      ownership,
      pid: pid ?? null,
      log: log ?? null,
      status: status ?? null,
      stoppedAt: stoppedAt ?? null,
    }));
    await writeReport(report);
    await runGate({
      id: "production-fresh-build",
      label: "fresh storefront production build after browser-service shutdown",
      args: ["run", "build"],
    });
    await writeReport(report);
    await runGate({
      id: "production-performance-service",
      label: "owned production-build storefront for performance",
      display: "npm run start -- -p 3100 -H 127.0.0.1",
      custom: startProductionStorefront,
      after: async (result) => result.summary,
    });
    report.browserServices = services.map(({ id, url, port, ownership, pid, log, profile, status, stoppedAt }) => ({
      id,
      url,
      port: port ?? null,
      ownership,
      pid: pid ?? null,
      log: log ?? null,
      profile: profile ?? null,
      status: status ?? null,
      stoppedAt: stoppedAt ?? null,
    }));
    await writeReport(report);
    await runGate({
      id: "performance",
      label: "production-build median-of-three mobile LCP/CLS/INP gate",
      args: ["run", "evidence:performance"],
      env: { PLAYWRIGHT_STOREFRONT_URL: "http://127.0.0.1:3100" },
      after: async () => {
        const performance = await readJson("docs/evidence/day10/generated/mobile-performance.json");
        if (performance.target !== "http://127.0.0.1:3100/") {
          throw new Error(`Performance report used the wrong target: ${performance.target}`);
        }
        if (!performance.passed) throw new Error(`Performance thresholds failed: ${JSON.stringify(performance.gates)}`);
        return { profile: performance.profile, medians: performance.medians, thresholds: performance.thresholds };
      },
    });
    await writeReport(report);
  }

  await runGate({
    id: "candidate-stability",
    label: "candidate source remained unchanged during verification",
    display: "Git commit and candidate source fingerprint stability",
    custom: async (log) => {
      const completedState = await collectGitState();
      report.repositoryAtCompletion = completedState;
      const stable =
        completedState.commit === report.repository.commit &&
        completedState.sourceFingerprint.sha256 === report.repository.sourceFingerprint.sha256;
      const summary = {
        stable,
        commit: completedState.commit,
        sourceFingerprint: completedState.sourceFingerprint,
      };
      log.write(`${JSON.stringify(summary, null, 2)}\n`);
      if (!stable) {
        throw new Error("Candidate source changed while Day-10 verification was running; rerun from a frozen candidate");
      }
      return { code: 0, stdout: JSON.stringify(summary), stderr: "", summary };
    },
    after: async (result) => result.summary,
  });
  await writeReport(report);

  const testSummaries = captured
    .filter((gate) => gate.summary && Number.isInteger(gate.summary.total))
    .map((gate) => ({ gate: gate.id, ...gate.summary }));
  const testTotals = testSummaries.reduce(
    (sum, item) => ({
      total: sum.total + item.total,
      passed: sum.passed + item.passed,
      failed: sum.failed + item.failed,
      skipped: sum.skipped + item.skipped,
      flaky: sum.flaky + (item.flaky ?? 0),
      todo: sum.todo + (item.todo ?? 0),
    }),
    { total: 0, passed: 0, failed: 0, skipped: 0, flaky: 0, todo: 0 },
  );
  report.status = "passed";
  report.automatedCandidatePassed = isFull;
  report.finalClosureEligible = false;
  report.completedAt = new Date().toISOString();
  report.durationMs = new Date(report.completedAt).getTime() - startedAt.getTime();
  report.totals = {
    gates: { total: captured.length, passed: captured.filter((gate) => gate.status === "passed").length, failed: 0 },
    tests: testTotals,
    byTestGate: testSummaries,
    note: isFull
      ? "All automated gates passed. Physical iPhone acceptance remains manual and is not included in these counts."
      : "Explicit quick mode passed; MySQL/Mailpit/full browser/evidence/performance closure gates were not run.",
  };
  await writeReport(report);
  process.stdout.write(
    `\n${JSON.stringify(
      {
        ok: true,
        mode,
        automatedCandidatePassed: report.automatedCandidatePassed,
        finalClosureEligible: false,
        gates: report.totals.gates,
        tests: report.totals.tests,
        evidence: report.evidencePath,
        physicalIphoneProof: "manual-user-acceptance-required",
      },
      null,
      2,
    )}\n`,
  );
}

async function handleFailure(error) {
  if (!reportPath) throw error;
  const existing = JSON.parse(await readFile(reportPath, "utf8"));
  existing.status = interruptedSignal ? "interrupted" : "failed";
  existing.automatedCandidatePassed = false;
  existing.finalClosureEligible = false;
  existing.completedAt = new Date().toISOString();
  existing.durationMs = new Date(existing.completedAt).getTime() - startedAt.getTime();
  existing.infrastructure = infrastructure;
  existing.browserServices = services.map(({ id, url, port, ownership, pid, log, status, stoppedAt }) => ({
    id,
    url,
    port: port ?? null,
    ownership,
    pid: pid ?? null,
    log: log ?? null,
    status: status ?? null,
    stoppedAt: stoppedAt ?? null,
  }));
  existing.failure = {
    signal: interruptedSignal,
    message: error instanceof Error ? error.message : String(error),
  };
  existing.gates = captured;
  existing.totals = {
    gates: {
      total: captured.length,
      passed: captured.filter((gate) => gate.status === "passed").length,
      failed: captured.filter((gate) => gate.status === "failed").length,
    },
  };
  await writeReport(existing);
}

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, () => {
    interruptedSignal = signal;
    for (const child of activeCommandChildren) child.kill("SIGTERM");
  });
}

try {
  await main();
} catch (error) {
  await handleFailure(error).catch((reportError) => {
    process.stderr.write(`Unable to write failure evidence: ${reportError instanceof Error ? reportError.stack : String(reportError)}\n`);
  });
  process.stderr.write(`${error instanceof Error ? error.stack : String(error)}\n`);
  process.exitCode = 1;
} finally {
  await stopOwnedBrowserServices();
}
