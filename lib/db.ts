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

  // Neon requires SSL/TLS. pg's `ssl: true` enables TLS with valid CA certs.
  // rejectUnauthorized: false is a common fallback but `true` works with Neon's
  // Let's Encrypt / DigiCert-issued certificates.
  const sslConfig = isNeonUrl(databaseUrl) ? true : undefined;

  // On Vercel serverless, cap concurrent connections per function so cold starts
  // don't exhaust Neon connections.
  const max = process.env.VERCEL === "1" ? 5 : undefined;

  globalDatabase.trustValuePool = new Pool({ connectionString: databaseUrl, ssl: sslConfig, max });
  return globalDatabase.trustValuePool;
}

export const db = new Proxy({} as Pool, {
  get(_target, property) {
    const pool = getPool();
    const value: unknown = Reflect.get(pool, property, pool);
    return typeof value === "function" ? value.bind(pool) : value;
  },
});
