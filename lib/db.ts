import "server-only";
import { Pool } from "pg";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error("DATABASE_URL is not configured.");

const globalDatabase = globalThis as typeof globalThis & { trustValuePool?: Pool };
export const db = globalDatabase.trustValuePool ?? new Pool({ connectionString: databaseUrl });
if (process.env.NODE_ENV !== "production") globalDatabase.trustValuePool = db;
