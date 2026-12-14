import { readFile } from "node:fs/promises";
import pg from "pg";

const { Pool } = pg;
const connectionString = process.env.DATABASE_URL ?? "postgresql://postgres:postgres@localhost:5432/trust_value";
const pool = new Pool({ connectionString });

try {
  const schema = await readFile(new URL("../database/schema.sql", import.meta.url), "utf8");
  const statements = schema.split(";").map((statement) => statement.trim()).filter((statement) => statement && !statement.startsWith("--"));
  const extension = statements.find((statement) => statement.startsWith("CREATE EXTENSION"));
  const userRole = statements.find((statement) => statement.startsWith("CREATE TYPE user_role"));
  if (extension) await pool.query(extension);
  if (userRole) {
    try {
      await pool.query(userRole);
    } catch (error) {
      if (error.code !== "42710") throw error;
    }
  }
  await pool.query("BEGIN");
  for (const statement of statements) {
    if (statement === extension || statement === userRole) continue;
    await pool.query(statement);
  }
  await pool.query("COMMIT");
  console.log("Trust & Value database schema is ready.");
} catch (error) {
  await pool.query("ROLLBACK").catch(() => undefined);
  console.error("Database setup failed:", error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
