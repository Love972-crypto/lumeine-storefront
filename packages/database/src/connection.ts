import { drizzle, type MySql2Database } from "drizzle-orm/mysql2";
import { createPool, type Pool, type PoolOptions } from "mysql2/promise";

import * as tables from "./schema.js";

export type LumeineDatabase = MySql2Database<typeof tables>;
export type TransactionClient = Parameters<
  Parameters<LumeineDatabase["transaction"]>[0]
>[0];

export type DatabaseOptions = {
  connectionLimit?: number;
  ssl?: boolean;
};

export type DatabaseHandle = {
  db: LumeineDatabase;
  pool: Pool;
  transaction: <T>(operation: (tx: TransactionClient) => Promise<T>) => Promise<T>;
  close: () => Promise<void>;
};

function requireConnectionUrl(value?: string): string {
  const connectionUrl = value ?? process.env.DATABASE_URL;
  if (!connectionUrl) {
    throw new Error(
      "DATABASE_URL is required. Example: mysql://user:password@127.0.0.1:3306/lumeine_local",
    );
  }
  return connectionUrl;
}

function toPoolOptions(connectionUrl: string, options: DatabaseOptions): PoolOptions {
  const url = new URL(connectionUrl);
  if (url.protocol !== "mysql:") {
    throw new Error("DATABASE_URL must use the mysql:// protocol");
  }

  const database = decodeURIComponent(url.pathname.replace(/^\//, ""));
  if (!database) {
    throw new Error("DATABASE_URL must include a database name");
  }

  const sslFromEnvironment = process.env.DATABASE_SSL?.toLowerCase() === "true";
  const sslFromUrl = ["true", "required", "verify_identity"].includes(
    (url.searchParams.get("ssl") ?? url.searchParams.get("ssl-mode") ?? "").toLowerCase(),
  );
  const ssl = options.ssl ?? (sslFromEnvironment || sslFromUrl);

  const poolOptions: PoolOptions = {
    host: url.hostname,
    port: url.port ? Number(url.port) : 3306,
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database,
    connectionLimit:
      options.connectionLimit ?? Number(process.env.DATABASE_POOL_SIZE ?? 10),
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

export function createDatabase(
  connectionUrl?: string,
  options: DatabaseOptions = {},
): DatabaseHandle {
  const resolvedUrl = requireConnectionUrl(connectionUrl);
  const pool = createPool(toPoolOptions(resolvedUrl, options));
  const db = drizzle(pool, { schema: tables, mode: "default" });

  return {
    db,
    pool,
    transaction: <T>(operation: (tx: TransactionClient) => Promise<T>) =>
      db.transaction(operation),
    close: () => pool.end(),
  };
}

export function withTransaction<T>(
  database: LumeineDatabase,
  operation: (tx: TransactionClient) => Promise<T>,
): Promise<T> {
  return database.transaction(operation);
}
