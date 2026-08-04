import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");

const parseExample = async (relativePath) => {
  const source = await readFile(resolve(root, relativePath), "utf8");
  const values = new Map();
  for (const [index, rawLine] of source.split(/\r?\n/u).entries()) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const separator = line.indexOf("=");
    if (separator < 1) throw new Error(`${relativePath}:${index + 1} is not KEY=value`);
    const key = line.slice(0, separator).trim();
    const value = line.slice(separator + 1).trim();
    if (!/^[A-Z][A-Z0-9_]*$/u.test(key)) {
      throw new Error(`${relativePath}:${index + 1} has invalid key ${key}`);
    }
    if (values.has(key)) throw new Error(`${relativePath} contains duplicate key ${key}`);
    values.set(key, value);
  }
  return values;
};

const apiKeys = [
  "NODE_ENV",
  "SERVICE_VERSION",
  "RELEASE_COMMIT",
  "DATABASE_MIGRATION_VERSION",
  "LOG_LEVEL",
  "HOST",
  "PORT",
  "GRACEFUL_SHUTDOWN_TIMEOUT_MS",
  "STORE_DRIVER",
  "CORS_ORIGINS",
  "MEDIA_ORIGIN",
  "COOKIE_SECRET",
  "COOKIE_DOMAIN",
  "ADMIN_DATA_ENCRYPTION_KEY",
  "DATABASE_URL",
  "DATABASE_SSL",
  "DATABASE_POOL_SIZE",
  "SEED_INITIAL_STOCK",
  "ADMIN_BOOTSTRAP_EMAIL",
  "ADMIN_BOOTSTRAP_PASSWORD",
  "ADMIN_BOOTSTRAP_TOTP_SECRET",
  "PAYMENT_DRIVER",
  "RAZORPAY_KEY_ID",
  "RAZORPAY_KEY_SECRET",
  "RAZORPAY_WEBHOOK_SECRET",
  "SHIPPING_DRIVER",
  "SHIPROCKET_TOKEN",
  "SHIPROCKET_WEBHOOK_SECRET",
  "EMAIL_DRIVER",
  "SMTP_HOST",
  "SMTP_PORT",
  "SMTP_SECURE",
  "SMTP_USER",
  "SMTP_PASSWORD",
  "SMTP_FROM",
  "INTERNAL_JOB_SECRET",
  "CHECKOUT_ENABLED",
  "SHIPMENT_CREATION_ENABLED",
  "RESERVATION_MINUTES",
  "QUOTE_MINUTES",
  "SESSION_DAYS",
  "ADMIN_SESSION_HOURS",
  "ADMIN_SESSION_IDLE_MINUTES",
  "ADMIN_LOGIN_CHALLENGE_MINUTES",
  "ADMIN_MAX_FAILED_ATTEMPTS",
  "ADMIN_LOCK_MINUTES",
  "OUTBOX_POLL_INTERVAL_MS",
  "RESERVATION_POLL_INTERVAL_MS",
  "STALE_CLAIM_MINUTES",
  "WORKER_BATCH_SIZE",
  "OUTBOX_MAX_ATTEMPTS",
  "CLEANUP_POLL_INTERVAL_MS",
  "WEBHOOK_RETENTION_DAYS",
  "SESSION_RETENTION_DAYS",
  "WORKER_HEALTH_PORT",
];

const adminKeys = ["LUMEINE_API_INTERNAL_URL", "NEXT_PUBLIC_API_URL"];
const databaseKeys = [
  "DATABASE_URL",
  "DATABASE_POOL_SIZE",
  "DATABASE_SSL",
  "SEED_INITIAL_STOCK",
  "DATABASE_MIGRATION_VERSION",
];

const rootValues = await parseExample(".env.example");
const apiValues = await parseExample("apps/api/.env.example");
const adminValues = await parseExample("apps/admin/.env.example");
const databaseValues = await parseExample("packages/database/.env.example");

const failures = [];
const compare = (keys, source, sourceName) => {
  for (const key of keys) {
    if (!rootValues.has(key)) failures.push(`root .env.example is missing ${key}`);
    if (!source.has(key)) failures.push(`${sourceName} is missing ${key}`);
    if (rootValues.has(key) && source.has(key) && rootValues.get(key) !== source.get(key)) {
      failures.push(`${sourceName} disagrees with root for ${key}`);
    }
  }
};

compare(apiKeys, apiValues, "apps/api/.env.example");
compare(adminKeys, adminValues, "apps/admin/.env.example");
compare(databaseKeys, databaseValues, "packages/database/.env.example");

const unexpectedApiKeys = [...apiValues.keys()].filter((key) => !apiKeys.includes(key));
if (unexpectedApiKeys.length > 0) {
  failures.push(`apps/api/.env.example has undocumented keys: ${unexpectedApiKeys.join(", ")}`);
}

const compose = await readFile(resolve(root, "compose.yaml"), "utf8");
for (const expected of [
  "MYSQL_DATABASE: lumeine",
  "MYSQL_USER: lumeine",
  "MYSQL_PASSWORD: lumeine_local_only",
  "image: axllent/mailpit:v1.30.6",
  "MP_DATABASE: /data/mailpit.db",
  "- lumeine_mailpit:/data",
  "lumeine_mailpit:",
  '"127.0.0.1:3307:3306"',
  '"127.0.0.1:1025:1025"',
  '"127.0.0.1:8025:8025"',
]) {
  if (!compose.includes(expected)) failures.push(`compose.yaml is missing canonical value ${expected}`);
}

if (!process.argv.includes("--contract-only")) {
  const [major] = process.versions.node.split(".").map(Number);
  if (major !== 22) failures.push(`Node 22 LTS is required; running ${process.version}`);
}

if (failures.length > 0) {
  process.stderr.write(`${JSON.stringify({ ok: false, check: "environment-contract", failures }, null, 2)}\n`);
  process.exitCode = 1;
} else {
  process.stdout.write(
    `${JSON.stringify({
      ok: true,
      check: "environment-contract",
      canonicalApiKeys: apiKeys.length,
      canonicalAdminKeys: adminKeys.length,
      canonicalDatabaseKeys: databaseKeys.length,
      node: process.version,
    })}\n`,
  );
}
