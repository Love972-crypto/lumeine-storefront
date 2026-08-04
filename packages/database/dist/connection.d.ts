import { type MySql2Database } from "drizzle-orm/mysql2";
import { type Pool } from "mysql2/promise";
import * as tables from "./schema.js";
export type LumeineDatabase = MySql2Database<typeof tables>;
export type TransactionClient = Parameters<Parameters<LumeineDatabase["transaction"]>[0]>[0];
export type DatabaseOptions = {
    connectionLimit?: number;
    ssl?: boolean;
    deadlockRetries?: number;
};
export type DatabaseHandle = {
    db: LumeineDatabase;
    pool: Pool;
    transaction: <T>(operation: (tx: TransactionClient) => Promise<T>) => Promise<T>;
    close: () => Promise<void>;
};
export declare function createDatabase(connectionUrl?: string, options?: DatabaseOptions): DatabaseHandle;
export declare function withTransaction<T>(database: LumeineDatabase, operation: (tx: TransactionClient) => Promise<T>): Promise<T>;
//# sourceMappingURL=connection.d.ts.map