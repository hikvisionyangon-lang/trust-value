import "server-only";
import { Pool } from "pg";

const globalDatabase = globalThis as typeof globalThis & { trustValuePool?: Pool };

function isNeonUrl(url: string): boolean {
  try {
    const hostname = new URL(url).hostname;
    return hostname.endsWith(".neon.tech") || hostname.includes("neondb");
  } catch {
    return false;
  }
}

function getPool(): Pool {
  if (globalDatabase.trustValuePool) return globalDatabase.trustValuePool;

  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (!databaseUrl) {
    throw new Error(
      "DATABASE_URL is not configured. Add the Neon pooled PostgreSQL connection string to the deployment environment (Vercel Project Settings → Environment Variables). Keep sslmode=require in the URL."
    );
  }

  // Neon requires TLS and terminates connections that sit idle too long.
  // `ssl: true` makes `pg` verify Neon's publicly trusted certificate.
  const sslConfig = isNeonUrl(databaseUrl) ? true : undefined;

  // Cap concurrent connections per serverless function so cold starts don't
  // exhaust the Neon pooler; reuse one pooled connection per warm function.
  const max = process.env.VERCEL === "1" ? 5 : undefined;

  globalDatabase.trustValuePool = new Pool({
    connectionString: databaseUrl,
    ssl: sslConfig,
    max,
    connectionTimeoutMillis: 10_000,
    idleTimeoutMillis: 30_000,
    application_name: "trust-value",
  });
  return globalDatabase.trustValuePool;
}

export const db = new Proxy({} as Pool, {
  get(_target, property) {
    const pool = getPool();
    const value: unknown = Reflect.get(pool, property, pool);
    return typeof value === "function" ? value.bind(pool) : value;
  },
});
