import { drizzle } from "drizzle-orm/mysql2";
import { createPool } from "mysql2/promise";
import * as tables from "./schema.js";
function requireConnectionUrl(value) {
    const connectionUrl = value ?? process.env.DATABASE_URL;
    if (!connectionUrl) {
        throw new Error("DATABASE_URL is required. Example: mysql://user:password@127.0.0.1:3306/lumeine_local");
    }
    return connectionUrl;
}
function toPoolOptions(connectionUrl, options) {
    const url = new URL(connectionUrl);
    if (url.protocol !== "mysql:") {
        throw new Error("DATABASE_URL must use the mysql:// protocol");
    }
    const database = decodeURIComponent(url.pathname.replace(/^\//, ""));
    if (!database) {
        throw new Error("DATABASE_URL must include a database name");
    }
    const sslFromEnvironment = process.env.DATABASE_SSL?.toLowerCase() === "true";
    const sslFromUrl = ["true", "required", "verify_identity"].includes((url.searchParams.get("ssl") ?? url.searchParams.get("ssl-mode") ?? "").toLowerCase());
    const ssl = options.ssl ?? (sslFromEnvironment || sslFromUrl);
    const poolOptions = {
        host: url.hostname,
        port: url.port ? Number(url.port) : 3306,
        user: decodeURIComponent(url.username),
        password: decodeURIComponent(url.password),
        database,
        connectionLimit: options.connectionLimit ?? Number(process.env.DATABASE_POOL_SIZE ?? 10),
        waitForConnections: true,
        queueLimit: 0,
        enableKeepAlive: true,
        keepAliveInitialDelay: 0,
        timezone: "Z",
        charset: "utf8mb4",
        supportBigNumbers: true,
    };
    return ssl ? { ...poolOptions, ssl: { rejectUnauthorized: true } } : poolOptions;
}
const isRetryableTransactionFailure = (error) => {
    let current = error;
    for (let depth = 0; depth < 4 && current && typeof current === "object"; depth += 1) {
        const candidate = current;
        if (candidate.code === "ER_LOCK_DEADLOCK" ||
            candidate.code === "ER_LOCK_WAIT_TIMEOUT" ||
            candidate.errno === 1213 ||
            candidate.errno === 1205) {
            return true;
        }
        current = candidate.cause;
    }
    return false;
};
const retryDelay = (attempt) => new Promise((resolve) => setTimeout(resolve, Math.min(100, 10 * 2 ** attempt)));
async function runTransactionWithRetry(database, operation, retries) {
    let attempt = 0;
    while (true) {
        try {
            return await database.transaction(operation, { isolationLevel: "read committed" });
        }
        catch (error) {
            if (!isRetryableTransactionFailure(error) || attempt >= retries)
                throw error;
            await retryDelay(attempt);
            attempt += 1;
        }
    }
}
export function createDatabase(connectionUrl, options = {}) {
    const resolvedUrl = requireConnectionUrl(connectionUrl);
    const pool = createPool(toPoolOptions(resolvedUrl, options));
    const db = drizzle(pool, { schema: tables, mode: "default" });
    const deadlockRetries = Math.max(0, Math.min(5, options.deadlockRetries ?? 3));
    return {
        db,
        pool,
        // Repository transactions combine locking reads with subsequent hydrated
        // reads. READ COMMITTED guarantees the hydrated read observes the row
        // version acquired after waiting for FOR UPDATE instead of an earlier
        // repeatable-read snapshot. Bounded retry handles MySQL's expected
        // deadlock/lock-timeout victim without hiding non-transient failures.
        transaction: (operation) => runTransactionWithRetry(db, operation, deadlockRetries),
        close: () => pool.end(),
    };
}
export function withTransaction(database, operation) {
    return runTransactionWithRetry(database, operation, 3);
}
//# sourceMappingURL=connection.js.map