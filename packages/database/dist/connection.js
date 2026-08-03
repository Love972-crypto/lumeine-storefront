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
export function createDatabase(connectionUrl, options = {}) {
    const resolvedUrl = requireConnectionUrl(connectionUrl);
    const pool = createPool(toPoolOptions(resolvedUrl, options));
    const db = drizzle(pool, { schema: tables, mode: "default" });
    return {
        db,
        pool,
        transaction: (operation) => db.transaction(operation),
        close: () => pool.end(),
    };
}
export function withTransaction(database, operation) {
    return database.transaction(operation);
}
//# sourceMappingURL=connection.js.map