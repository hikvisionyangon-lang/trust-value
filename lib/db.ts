import "server-only";
import { Pool } from "pg";

const globalDatabase = globalThis as typeof globalThis & { trustValuePool?: Pool };

function getPool(): Pool {
  if (globalDatabase.trustValuePool) return globalDatabase.trustValuePool;

  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is not configured. Add the Neon PostgreSQL connection string to the deployment environment.");
  }

  globalDatabase.trustValuePool = new Pool({ connectionString: databaseUrl });
  return globalDatabase.trustValuePool;
}

export const db = new Proxy({} as Pool, {
  get(_target, property) {
    const pool = getPool();
    const value: unknown = Reflect.get(pool, property, pool);
    return typeof value === "function" ? value.bind(pool) : value;
  },
});
