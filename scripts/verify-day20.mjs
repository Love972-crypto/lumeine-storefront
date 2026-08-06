import { spawn } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";

const root = process.cwd();
const npmCli = process.env.npm_execpath;
if (!npmCli) {
  throw new Error("verify:day20 must be launched through npm so the pinned npm runtime is explicit");
}

const playwrightCli = path.join(root, "node_modules", "@playwright", "test", "cli.js");
const runStartedAt = new Date();
const runId = runStartedAt.toISOString().replaceAll(":", "-").replaceAll(".", "-");
const evidenceRoot = path.join(root, "docs", "evidence", "day20");
const runRoot = path.join(evidenceRoot, "runs", runId);
const logsRoot = path.join(runRoot, "logs");
const results = [];
let activeChild = null;
let candidateCommit = null;
let candidateBuildId = null;

await mkdir(logsRoot, { recursive: true });

function sanitizedEnvironment(extra = {}) {
  const env = { ...process.env, ...extra };
  delete env.DAY10_BROWSER_SERVICES_MANAGED;
  env.CI = "1";
  env.DAY20_BROWSER_PREBUILT = "1";
  env.PLAYWRIGHT_ADMIN_PASSWORD = "Day10Browser!123";
  env.PLAYWRIGHT_EVIDENCE_ROOT = "docs/evidence/day20";
  if (candidateCommit && candidateBuildId) {
    env.RELEASE_COMMIT = candidateCommit;
    env.LUMEINE_BUILD_ID = candidateBuildId;
  }
  return env;
}

async function runProcess(id, command, args, options = {}) {
  const startedAt = Date.now();
  const logPath = path.join(logsRoot, `${id}.log`);
  const chunks = [];
  process.stdout.write(`\n[day20] ${id}\n`);
  const code = await new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: root,
      env: sanitizedEnvironment(options.env),
      windowsHide: true,
      stdio: ["ignore", "pipe", "pipe"],
    });
    activeChild = child;
    const forward = (chunk, stream) => {
      chunks.push(Buffer.from(chunk));
      stream.write(chunk);
    };
    child.stdout.on("data", (chunk) => forward(chunk, process.stdout));
    child.stderr.on("data", (chunk) => forward(chunk, process.stderr));
    child.once("error", reject);
    child.once("close", (exitCode) => {
      activeChild = null;
      resolve(exitCode ?? 1);
    });
  });
  await writeFile(logPath, Buffer.concat(chunks));
  const result = {
    id,
    status: code === 0 ? "passed" : "failed",
    exitCode: code,
    durationMs: Date.now() - startedAt,
    log: path.relative(root, logPath).replaceAll(path.sep, "/"),
  };
  results.push(result);
  if (code !== 0) throw new Error(`${id} failed with exit code ${code}`);
  return result;
}

async function runNpm(id, args) {
  return runProcess(id, process.execPath, [npmCli, ...args]);
}

async function runPlaywright(id, files, projects) {
  const args = [playwrightCli, "test", ...files, "--workers=1"];
  for (const project of projects) args.push(`--project=${project}`);
  return runProcess(id, process.execPath, args);
}

async function gitOutput(args) {
  const chunks = [];
  const code = await new Promise((resolve, reject) => {
    const child = spawn("git", args, { cwd: root, windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
    child.stdout.on("data", (chunk) => chunks.push(Buffer.from(chunk)));
    child.stderr.on("data", (chunk) => chunks.push(Buffer.from(chunk)));
    child.once("error", reject);
    child.once("close", (exitCode) => resolve(exitCode ?? 1));
  });
  if (code !== 0) throw new Error(`git ${args.join(" ")} failed: ${Buffer.concat(chunks).toString("utf8")}`);
  return Buffer.concat(chunks).toString("utf8").trim();
}

async function writeSummary(status, error = null) {
  const commit = await gitOutput(["rev-parse", "HEAD"]).catch(() => null);
  const summary = {
    schemaVersion: 1,
    status,
    runId,
    commit,
    buildId: candidateBuildId,
    startedAt: runStartedAt.toISOString(),
    completedAt: new Date().toISOString(),
    node: process.version,
    npmExecPath: npmCli,
    error: error instanceof Error ? error.message : error ? String(error) : null,
    results,
  };
  const serialized = `${JSON.stringify(summary, null, 2)}\n`;
  await writeFile(path.join(runRoot, "summary.json"), serialized, "utf8");
  await writeFile(path.join(evidenceRoot, "latest.json"), serialized, "utf8");
  return summary;
}

function terminateActiveChild(signal) {
  if (activeChild && activeChild.exitCode === null) activeChild.kill(signal);
}
process.once("SIGINT", () => terminateActiveChild("SIGINT"));
process.once("SIGTERM", () => terminateActiveChild("SIGTERM"));

const customerFiles = [
  "tests/e2e/day11-catalogue-api.spec.ts",
  "tests/e2e/day12-guest-commerce.spec.ts",
  "tests/e2e/day13-checkout-order.spec.ts",
];
const adminFoundationFiles = [
  "tests/e2e/day14-admin-auth.spec.ts",
  "tests/e2e/day15-admin-catalogue.spec.ts",
  "tests/e2e/day16-admin-inventory.spec.ts",
];
const adminOperationsFiles = [
  "tests/e2e/day17-admin-orders.spec.ts",
  "tests/e2e/day18-admin-returns.spec.ts",
  "tests/e2e/day19-integrated-hardening.spec.ts",
];
const nonFirefoxDeviceProjects = [
  "chromium-1366x768",
  "edge-1440x900",
  "webkit-1440x900",
  "chromium-1920x1080",
  "chromium-320x568-touch",
  "webkit-390x844-touch",
  "chromium-412x915-touch",
  "chromium-768x1024-tablet",
  "webkit-820x1180-tablet",
  "chromium-844x390-landscape",
  "webkit-390x844-reduced-motion",
];

try {
  const trackedChanges = await gitOutput(["status", "--porcelain", "--untracked-files=no"]);
  if (trackedChanges) {
    throw new Error(`tracked worktree must be clean before Day 20 verification:\n${trackedChanges}`);
  }
  candidateCommit = await gitOutput(["rev-parse", "HEAD"]);
  candidateBuildId = `day20-${candidateCommit.slice(0, 12)}`;
  await runProcess("diff-check", "git", ["diff", "--check", "HEAD"]);
  await runNpm("environment", ["run", "verify:environment"]);
  await runNpm("typecheck", ["run", "typecheck"]);
  await runNpm("lint", ["run", "lint"]);
  await runNpm("build", ["run", "build:all"]);
  await runNpm("contracts", ["run", "test:contracts"]);
  await runNpm("database", ["run", "test:database"]);
  await runNpm("api", ["run", "test:api"]);
  await runNpm("admin-unit", ["test", "--workspace", "@lumeine/admin"]);
  await runNpm("local-origin", ["run", "test:local-origin"]);
  await runNpm("storefront", ["run", "test:storefront"]);
  await runNpm("closure-harness", ["run", "test:closure-harness"]);
  await runNpm("dependency-audit", ["audit", "--omit=dev", "--audit-level=high"]);

  await runPlaywright(
    "browser-customer-canonical",
    [...customerFiles, "tests/e2e/day20-release-identity.spec.ts"],
    ["chrome-1440x900"],
  );
  await runPlaywright("browser-admin-foundation", adminFoundationFiles, ["chrome-1440x900"]);
  await runPlaywright("browser-admin-operations", adminOperationsFiles, ["chrome-1440x900"]);
  await runPlaywright(
    "browser-day19-device-engines",
    ["tests/e2e/day19-integrated-hardening.spec.ts"],
    nonFirefoxDeviceProjects,
  );
  await runPlaywright(
    "browser-day19-firefox",
    ["tests/e2e/day19-integrated-hardening.spec.ts"],
    ["firefox-1440x900"],
  );

  const summary = await writeSummary("passed");
  process.stdout.write(`\n[day20] PASS ${summary.commit} — ${results.length} gates\n`);
} catch (error) {
  await writeSummary("failed", error);
  process.stderr.write(`\n[day20] FAIL ${error instanceof Error ? error.stack : String(error)}\n`);
  process.exitCode = 1;
}
