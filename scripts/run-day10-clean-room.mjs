import { createHash } from "node:crypto";
import { spawn } from "node:child_process";
import {
  cp,
  mkdir,
  mkdtemp,
  readFile,
  rename,
  stat,
  writeFile,
} from "node:fs/promises";
import path from "node:path";
import process from "node:process";

const sourceRoot = path.resolve(import.meta.dirname, "..");
const npmCli = process.env.npm_execpath;
const runtimeBase = path.resolve(
  process.env.DAY10_CLEAN_ROOM_ROOT ?? path.join(sourceRoot, "..", "lumeine-day10-clean-room"),
);
const wrapperStartedAt = new Date().toISOString();
const sha256 = (value) => createHash("sha256").update(value).digest("hex");
const comparablePath = (value) =>
  process.platform === "win32" ? path.resolve(value).toLowerCase() : path.resolve(value);

let cloneRoot;
let evidenceRoot;
let terminalEvidencePath;
let activeChild;
let finalPayload;
let terminalError;
let terminalComplete = false;

const lifecycle = {
  phase: "initializing",
  interrupted: false,
  firstSignal: null,
  signals: [],
  childCleanup: [],
  asynchronousErrors: [],
};

class InterruptedError extends Error {
  constructor() {
    super(`Clean-room verification interrupted by ${lifecycle.firstSignal ?? "signal"}`);
    this.name = "InterruptedError";
    this.code = "DAY10_CLEAN_ROOM_INTERRUPTED";
  }
}

const assertNotInterrupted = () => {
  if (lifecycle.interrupted) throw new InterruptedError();
};

const delay = (milliseconds) =>
  new Promise((resolve) => {
    const timer = setTimeout(resolve, milliseconds);
    timer.unref?.();
  });

const forceKillTree = async (context, reason) => {
  if (!context || context.exited || !context.child.pid) return;
  if (context.forcePromise) return context.forcePromise;

  context.forcePromise = (async () => {
    const record = {
      command: context.command,
      pid: context.child.pid,
      reason,
      requestedAt: new Date().toISOString(),
      method: process.platform === "win32" ? "taskkill /PID /T /F" : "SIGKILL process group",
      ok: false,
    };
    try {
      if (process.platform === "win32") {
        const stdout = [];
        const stderr = [];
        const killer = spawn(
          "taskkill.exe",
          ["/PID", String(context.child.pid), "/T", "/F"],
          {
            windowsHide: true,
            stdio: ["ignore", "pipe", "pipe"],
          },
        );
        killer.stdout.on("data", (chunk) => stdout.push(chunk.toString()));
        killer.stderr.on("data", (chunk) => stderr.push(chunk.toString()));
        const result = await new Promise((resolve, reject) => {
          killer.once("error", reject);
          killer.once("close", (code, signal) => resolve({ code, signal }));
        });
        record.exitCode = result.code;
        record.signal = result.signal;
        record.output = `${stdout.join("")}\n${stderr.join("")}`.trim().slice(0, 2_000);
        record.ok = result.code === 0 || context.exited;
      } else {
        try {
          process.kill(-context.child.pid, "SIGKILL");
          record.ok = true;
        } catch (error) {
          if (error && typeof error === "object" && "code" in error && error.code === "ESRCH") {
            record.ok = true;
          } else {
            throw error;
          }
        }
      }
    } catch (error) {
      record.error = error instanceof Error ? error.message : String(error);
      lifecycle.asynchronousErrors.push({
        at: new Date().toISOString(),
        source: "force-kill",
        message: record.error,
      });
    } finally {
      record.completedAt = new Date().toISOString();
      lifecycle.childCleanup.push(record);
      context.forcePromise = null;
    }
  })();

  return context.forcePromise;
};

const scheduleBoundedForceKill = (context) => {
  if (!context || context.exited || context.forceTimer) return;
  context.forceTimer = setTimeout(() => {
    context.forceTimer = null;
    void forceKillTree(context, "30-second graceful-signal deadline expired");
  }, 30_000);
  context.forceTimer.unref?.();
};

const forwardFirstSignal = (context, signal) => {
  if (!context || context.exited || !context.child.pid) return;
  const record = {
    command: context.command,
    pid: context.child.pid,
    reason: `first ${signal}`,
    requestedAt: new Date().toISOString(),
    ok: false,
  };
  try {
    if (process.platform === "win32") {
      // Console Ctrl+C is delivered to the verifier and wrapper together. Killing only
      // the direct process here could orphan its service children, so allow its cleanup
      // handler to run before the exact PID tree is force-terminated at the deadline.
      record.method = "shared Windows console signal; 30-second grace period";
      record.ok = true;
    } else {
      record.method = `${signal} process group`;
      process.kill(-context.child.pid, signal);
      record.ok = true;
    }
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "ESRCH") {
      record.ok = true;
    } else {
      record.error = error instanceof Error ? error.message : String(error);
      lifecycle.asynchronousErrors.push({
        at: new Date().toISOString(),
        source: "signal-forward",
        message: record.error,
      });
    }
  } finally {
    record.completedAt = new Date().toISOString();
    lifecycle.childCleanup.push(record);
    scheduleBoundedForceKill(context);
  }
};

const handleSignal = (signal) => {
  if (terminalComplete) return;
  lifecycle.interrupted = true;
  lifecycle.firstSignal ??= signal;
  lifecycle.signals.push({ signal, at: new Date().toISOString() });
  process.exitCode = lifecycle.firstSignal === "SIGINT" ? 130 : 143;

  const context = activeChild;
  if (!context || context.exited) return;
  if (lifecycle.signals.length === 1) {
    forwardFirstSignal(context, signal);
    return;
  }
  void forceKillTree(context, `repeated ${signal}`);
};

process.on("SIGINT", handleSignal);
process.on("SIGTERM", handleSignal);

const run = async (executable, args, options = {}) => {
  assertNotInterrupted();
  if (activeChild && !activeChild.exited) {
    throw new Error(`Cannot spawn ${executable}; another managed child is still active`);
  }

  const startedAt = new Date();
  const stdout = [];
  const stderr = [];
  const child = spawn(executable, args, {
    cwd: options.cwd ?? sourceRoot,
    env: options.env ?? process.env,
    windowsHide: true,
    detached: process.platform !== "win32",
    stdio: ["ignore", "pipe", "pipe"],
  });
  const context = {
    child,
    command: [executable, ...args].join(" "),
    exited: false,
    forceTimer: null,
    forcePromise: null,
  };
  activeChild = context;

  child.stdout.on("data", (chunk) => {
    const value = chunk.toString();
    stdout.push(value);
    if (options.echo !== false) process.stdout.write(value);
  });
  child.stderr.on("data", (chunk) => {
    const value = chunk.toString();
    stderr.push(value);
    if (options.echo !== false) process.stderr.write(value);
  });

  let result;
  try {
    result = await new Promise((resolve, reject) => {
      child.once("error", reject);
      child.once("close", (code, signal) => resolve({ code, signal }));
    });
  } finally {
    context.exited = true;
    if (context.forceTimer) clearTimeout(context.forceTimer);
    if (activeChild === context) activeChild = undefined;
  }

  const completedAt = new Date();
  const output = `${stdout.join("")}\n${stderr.join("")}`.replaceAll("\r\n", "\n");
  if (options.logPath) await writeFile(options.logPath, output, "utf8");
  assertNotInterrupted();
  return {
    ...result,
    stdout: stdout.join(""),
    stderr: stderr.join(""),
    output,
    startedAt: startedAt.toISOString(),
    completedAt: completedAt.toISOString(),
  };
};

const gitOutput = async (args, cwd = sourceRoot) => {
  const result = await run("git", args, { cwd, echo: false });
  if (result.code !== 0) {
    throw new Error(`git ${args.join(" ")} failed: ${result.stderr.trim()}`);
  }
  return result.stdout.trim();
};

const isGeneratedEvidence = (relative) => {
  const normalized = relative.replaceAll("\\", "/");
  return (
    normalized.startsWith("docs/evidence/day10/runs/") ||
    normalized === "docs/evidence/day10/verification-latest.json" ||
    normalized.startsWith("docs/evidence/day10/playwright-artifacts/") ||
    normalized.startsWith("docs/evidence/day10/playwright-report/") ||
    normalized.startsWith("docs/evidence/day10/mysql/") ||
    (normalized.startsWith("docs/evidence/day10/generated/") && !normalized.endsWith("/.gitkeep")) ||
    (normalized.startsWith("docs/evidence/day10/screenshots/") && !normalized.endsWith("/.gitkeep"))
  );
};

const assertSourceStillFrozen = async (expectedCommit, phase) => {
  const observedCommit = await gitOutput(["rev-parse", "HEAD"]);
  const trackedDiff = await run("git", ["diff", "--quiet", "HEAD", "--"], { echo: false });
  const untracked = (await gitOutput(["ls-files", "--others", "--exclude-standard", "-z"]))
    .split("\0")
    .filter(Boolean);
  const uncommittedSource = untracked.filter((relative) => !isGeneratedEvidence(relative));
  if (
    observedCommit !== expectedCommit ||
    trackedDiff.code !== 0 ||
    uncommittedSource.length > 0
  ) {
    throw new Error(
      `Source candidate changed during clean-room verification (${phase}): ` +
      JSON.stringify({
        expectedCommit,
        observedCommit,
        trackedDiffExitCode: trackedDiff.code,
        uncommittedSource,
      }),
    );
  }
  return {
    phase,
    verifiedAt: new Date().toISOString(),
    commit: observedCommit,
    generatedEvidenceFileCount: untracked.length - uncommittedSource.length,
  };
};

const atomicWriteJson = async (target, value) => {
  const temporary = `${target}.${process.pid}.${Date.now()}.tmp`;
  await writeFile(temporary, `${JSON.stringify(value, null, 2)}\n`, "utf8");
  await rename(temporary, target);
};

const errorDetails = (error) => ({
  name: error instanceof Error ? error.name : "Error",
  message: error instanceof Error ? error.message : String(error),
  code:
    error && typeof error === "object" && "code" in error && typeof error.code === "string"
      ? error.code
      : null,
});

const writeTerminalEvidence = async (status, error = null) => {
  if (!evidenceRoot || !terminalEvidencePath) return null;
  await atomicWriteJson(terminalEvidencePath, {
    schemaVersion: 1,
    preparedBy: "scripts/run-day10-clean-room.mjs",
    status,
    exitCode:
      status === "passed"
        ? 0
        : status === "prepared"
          ? null
        : lifecycle.firstSignal === "SIGINT"
          ? 130
          : lifecycle.firstSignal === "SIGTERM"
            ? 143
            : 1,
    startedAt: wrapperStartedAt,
    completedAt: new Date().toISOString(),
    pid: process.pid,
    sourceRoot,
    runtimeBase,
    cloneRoot: cloneRoot ?? null,
    evidenceRoot,
    phase: lifecycle.phase,
    interrupted: lifecycle.interrupted,
    firstSignal: lifecycle.firstSignal,
    signals: lifecycle.signals,
    childCleanup: lifecycle.childCleanup,
    asynchronousErrors: lifecycle.asynchronousErrors,
    error: error ? errorDetails(error) : null,
  });
  return terminalEvidencePath;
};

const cleanupActiveChild = async () => {
  const context = activeChild;
  if (!context || context.exited) return;
  if (context.forceTimer) {
    clearTimeout(context.forceTimer);
    context.forceTimer = null;
  }
  await forceKillTree(context, "wrapper finally cleanup");
  const deadline = Date.now() + 5_000;
  while (!context.exited && Date.now() < deadline) await delay(50);
  if (!context.exited) {
    lifecycle.asynchronousErrors.push({
      at: new Date().toISOString(),
      source: "finally-cleanup",
      message: `Managed child PID ${context.child.pid} did not report exit after forced tree cleanup`,
    });
  }
};

const execute = async () => {
  const sourcePrefix = `${comparablePath(sourceRoot)}${path.sep}`;
  if (
    comparablePath(runtimeBase) === comparablePath(sourceRoot) ||
    comparablePath(runtimeBase).startsWith(sourcePrefix)
  ) {
    throw new Error("DAY10_CLEAN_ROOM_ROOT must be outside the source repository");
  }

  await mkdir(runtimeBase, { recursive: true });
  cloneRoot = await mkdtemp(path.join(runtimeBase, "candidate-"));
  evidenceRoot = path.join(runtimeBase, "provenance", path.basename(cloneRoot));
  await mkdir(evidenceRoot, { recursive: true });
  terminalEvidencePath = path.join(evidenceRoot, "clean-room-terminal.json");

  if (!npmCli) {
    throw new Error("Run the clean-room harness with `npm run verify:day10:clean-room`");
  }
  if (process.env.DAY10_VERIFY_MODE === "quick") {
    throw new Error("The clean-room harness always runs the complete full Day-10 gate");
  }
  assertNotInterrupted();

  lifecycle.phase = "source-freeze-check";
  const commit = await gitOutput(["rev-parse", "HEAD"]);
  const initialSourceFreeze = await assertSourceStillFrozen(commit, "initial-clone-boundary");

  lifecycle.phase = "clone";
  const cloneLogPath = path.join(evidenceRoot, "clone.log");
  const cloneStartedAt = new Date().toISOString();
  const cloneResult = await run(
    "git",
    ["clone", "--no-hardlinks", "--no-checkout", sourceRoot, cloneRoot],
    { logPath: cloneLogPath },
  );
  if (cloneResult.code !== 0) {
    throw new Error(`Fresh clone failed; evidence retained at ${cloneLogPath}`);
  }

  lifecycle.phase = "checkout";
  const checkoutLogPath = path.join(evidenceRoot, "checkout.log");
  const checkoutResult = await run("git", ["checkout", "--detach", commit], {
    cwd: cloneRoot,
    logPath: checkoutLogPath,
  });
  if (checkoutResult.code !== 0) {
    throw new Error(`Clean-room checkout failed in ${cloneRoot}`);
  }
  const cloneCompletedAt = new Date().toISOString();
  if ((await gitOutput(["status", "--porcelain=v1"], cloneRoot)) !== "") {
    throw new Error("Fresh clone is unexpectedly dirty before npm ci");
  }

  lifecycle.phase = "npm-ci";
  const npmCiLogPath = path.join(evidenceRoot, "npm-ci.log");
  const npmCi = await run(process.execPath, [npmCli, "ci"], {
    cwd: cloneRoot,
    logPath: npmCiLogPath,
    env: {
      ...process.env,
      PATH: `${path.dirname(process.execPath)}${path.delimiter}${process.env.PATH ?? ""}`,
    },
  });
  if (npmCi.code !== 0) {
    throw new Error(`npm ci failed; evidence retained at ${npmCiLogPath}`);
  }

  lifecycle.phase = "provenance";
  const packageLockBytes = await readFile(path.join(cloneRoot, "package-lock.json"));
  const cloneLogBytes = await readFile(cloneLogPath);
  const checkoutLogBytes = await readFile(checkoutLogPath);
  const npmCiLogBytes = await readFile(npmCiLogPath);
  const provenancePath = path.join(evidenceRoot, "clean-room-provenance.json");
  const provenance = {
    schemaVersion: 1,
    preparedBy: "scripts/run-day10-clean-room.mjs",
    sourceRoot,
    cloneRoot,
    commit,
    packageLockSha256: sha256(packageLockBytes),
    clone: {
      command: "git clone --no-hardlinks --no-checkout <source> <clone>",
      startedAt: cloneResult.startedAt,
      completedAt: cloneResult.completedAt,
      exitCode: 0,
      logPath: cloneLogPath,
      logSha256: sha256(cloneLogBytes),
    },
    checkout: {
      command: "git checkout --detach <commit>",
      startedAt: checkoutResult.startedAt,
      completedAt: checkoutResult.completedAt,
      exitCode: 0,
      logPath: checkoutLogPath,
      logSha256: sha256(checkoutLogBytes),
      sequenceStartedAt: cloneStartedAt,
      sequenceCompletedAt: cloneCompletedAt,
    },
    npmCi: {
      command: "npm ci",
      startedAt: npmCi.startedAt,
      completedAt: npmCi.completedAt,
      exitCode: 0,
      logPath: npmCiLogPath,
      logSha256: sha256(npmCiLogBytes),
    },
    sourceFreeze: initialSourceFreeze,
  };
  await atomicWriteJson(provenancePath, provenance);
  assertNotInterrupted();

  lifecycle.phase = "verify-day10";
  const verifyLogPath = path.join(evidenceRoot, "verify-day10.log");
  const verification = await run(process.execPath, [npmCli, "run", "verify:day10"], {
    cwd: cloneRoot,
    logPath: verifyLogPath,
    env: {
      ...process.env,
      PATH: `${path.dirname(process.execPath)}${path.delimiter}${process.env.PATH ?? ""}`,
      DAY10_VERIFY_MODE: "full",
      DAY10_CLEAN_ROOM: "1",
      DAY10_CLEAN_ROOM_PROVENANCE: provenancePath,
      DAY10_CLEAN_ROOM_ROOT: runtimeBase,
    },
  });
  if (verification.code !== 0) {
    throw new Error(
      `Clean-room Day-10 verification failed; clone and logs retained at ${cloneRoot} and ${evidenceRoot}`,
    );
  }

  lifecycle.phase = "validate-report";
  const latestRelative = "docs/evidence/day10/verification-latest.json";
  const latestSource = path.join(cloneRoot, latestRelative);
  const latestBytes = await readFile(latestSource);
  const latest = JSON.parse(latestBytes.toString("utf8"));
  if (latest.status !== "passed" || latest.mode !== "full" || latest.cleanup?.status !== "passed") {
    throw new Error("Clean-room command exited zero without a terminal full-pass report");
  }
  if (latest.repository?.commit !== commit || latest.runEnvironment?.cleanRoom?.verified !== true) {
    throw new Error("Clean-room report identity or provenance flag does not match the requested candidate");
  }

  if (
    typeof latest.evidencePath !== "string" ||
    !/^docs\/evidence\/day10\/runs\/[a-zA-Z0-9._-]+\/verification\.json$/u.test(
      latest.evidencePath,
    )
  ) {
    throw new Error("Clean-room report has an unsafe or unexpected evidence path");
  }
  const verifierReportSource = path.join(cloneRoot, latest.evidencePath);
  const verifierReportBytes = await readFile(verifierReportSource);
  if (sha256(verifierReportBytes) !== sha256(latestBytes)) {
    throw new Error("Clean-room per-run report and latest report are not identical");
  }
  const verifierTerminalCommitPath = path.join(
    path.dirname(verifierReportSource),
    "terminal-commit.json",
  );
  const verifierTerminalCommitBytes = await readFile(verifierTerminalCommitPath);
  const verifierTerminalCommit = JSON.parse(verifierTerminalCommitBytes.toString("utf8"));
  if (
    verifierTerminalCommit?.schemaVersion !== 1 ||
    verifierTerminalCommit?.gate !== "lumeine-day10" ||
    verifierTerminalCommit?.status !== "committed" ||
    verifierTerminalCommit?.report !== "verification.json" ||
    verifierTerminalCommit?.reportSha256 !== sha256(verifierReportBytes) ||
    verifierTerminalCommit?.latestSha256 !== sha256(latestBytes) ||
    verifierTerminalCommit?.startedAt !== latest.startedAt ||
    verifierTerminalCommit?.completedAt !== latest.completedAt
  ) {
    throw new Error("Clean-room verifier report lacks a valid terminal commit sentinel");
  }

  lifecycle.phase = "pre-import-source-freeze";
  const preImportSourceFreeze = await assertSourceStillFrozen(
    commit,
    "pre-evidence-import-boundary",
  );

  const copyIfPresent = async (relative) => {
    assertNotInterrupted();
    if (path.isAbsolute(relative)) throw new Error(`Refusing absolute evidence path ${relative}`);
    const source = path.resolve(cloneRoot, relative);
    const destination = path.resolve(sourceRoot, relative);
    const cloneEvidenceRoot = path.resolve(cloneRoot, "docs", "evidence", "day10");
    const sourceEvidenceRoot = path.resolve(sourceRoot, "docs", "evidence", "day10");
    const within = (candidate, parent) =>
      comparablePath(candidate) === comparablePath(parent) ||
      comparablePath(candidate).startsWith(`${comparablePath(parent)}${path.sep}`);
    if (!within(source, cloneEvidenceRoot) || !within(destination, sourceEvidenceRoot)) {
      throw new Error(`Refusing evidence copy outside the Day-10 evidence tree: ${relative}`);
    }
    try {
      await stat(source);
    } catch (error) {
      if (error && typeof error === "object" && "code" in error && error.code === "ENOENT") {
        return false;
      }
      throw error;
    }
    await mkdir(path.dirname(destination), { recursive: true });
    await cp(source, destination, { recursive: true, force: true });
    assertNotInterrupted();
    return true;
  };

  lifecycle.phase = "import-evidence";
  const runDirectory = path.dirname(latest.evidencePath);
  const imported = [];
  for (const relative of [
    runDirectory,
    "docs/evidence/day10/generated",
    "docs/evidence/day10/mysql",
    "docs/evidence/day10/playwright-artifacts",
    "docs/evidence/day10/playwright-report",
    "docs/evidence/day10/screenshots",
    latestRelative,
  ]) {
    if (await copyIfPresent(relative)) imported.push(relative);
  }

  const importedReport = path.join(sourceRoot, latest.evidencePath);
  const importedReportSha256 = sha256(await readFile(importedReport));
  assertNotInterrupted();
  lifecycle.phase = "complete";
  return {
    commandPassed: true,
    automatedTwoRunQualified: latest.automatedTwoRunQualified === true,
    automatedCandidatePassed: latest.automatedCandidatePassed === true,
    finalClosureEligible: latest.finalClosureEligible === true,
    consecutiveFullRuns: latest.consecutiveFullRuns ?? null,
    physicalIphoneProof: latest.physicalIphoneProof ?? null,
    commit,
    cloneRoot,
    provenancePath,
    verifyLogPath,
    terminalEvidencePath,
    importedReport,
    importedReportSha256,
    verifierTerminalCommit: {
      path: verifierTerminalCommitPath,
      sha256: sha256(verifierTerminalCommitBytes),
      reportSha256: verifierTerminalCommit.reportSha256,
      committedAt: verifierTerminalCommit.committedAt,
    },
    sourceFreeze: {
      initial: initialSourceFreeze,
      preImport: preImportSourceFreeze,
      terminal: null,
    },
    imported,
    note:
      "Clean-room automation passed and the clone is retained for audit. " +
      "This is not final closure until the report's two-run and physical-iPhone gates are accepted.",
  };
};

try {
  finalPayload = await execute();
  assertNotInterrupted();
} catch (error) {
  terminalError = error;
} finally {
  try {
    await cleanupActiveChild();
  } catch (error) {
    lifecycle.asynchronousErrors.push({
      at: new Date().toISOString(),
      source: "finally-cleanup",
      message: error instanceof Error ? error.message : String(error),
    });
    terminalError ??= error;
  }
}

if (lifecycle.interrupted && !terminalError) terminalError = new InterruptedError();
if (lifecycle.asynchronousErrors.length > 0 && !terminalError) {
  terminalError = new Error("Clean-room wrapper cleanup reported asynchronous errors");
}

try {
  if (terminalError) {
    await writeTerminalEvidence("failed", terminalError);
  } else {
    // Publish a non-green prepared state first. Only the final atomic rename
    // below exposes "passed", and the synchronous terminalComplete boundary
    // prevents a later signal from contradicting that committed artifact.
    await writeTerminalEvidence("prepared");
    await new Promise((resolve) => setImmediate(resolve));
    if (lifecycle.interrupted) {
      terminalError = new InterruptedError();
      await writeTerminalEvidence("failed", terminalError);
    } else {
      try {
        lifecycle.phase = "terminal-source-freeze";
        finalPayload.sourceFreeze.terminal = await assertSourceStillFrozen(
          finalPayload.commit,
          "terminal-publication-boundary",
        );
      } catch (error) {
        terminalError = error;
      }
      if (terminalError || lifecycle.interrupted) {
        terminalError ??= new InterruptedError();
        await writeTerminalEvidence("failed", terminalError);
      } else {
        lifecycle.phase = "complete";
        await writeTerminalEvidence("passed");
        if (lifecycle.interrupted) {
          terminalError = new InterruptedError();
          await writeTerminalEvidence("failed", terminalError);
        }
      }
    }
  }
} catch (error) {
  terminalError ??= error;
}

if (terminalError) {
  process.off("SIGINT", handleSignal);
  process.off("SIGTERM", handleSignal);
  if (!process.exitCode) process.exitCode = 1;
  process.stderr.write(
    `${JSON.stringify({
      ok: false,
      error: errorDetails(terminalError),
      interrupted: lifecycle.interrupted,
      terminalEvidencePath: terminalEvidencePath ?? null,
      cloneRoot: cloneRoot ?? null,
      evidenceRoot: evidenceRoot ?? null,
    }, null, 2)}\n`,
  );
} else {
  terminalComplete = true;
  process.stdout.write(`${JSON.stringify(finalPayload, null, 2)}\n`);
}
