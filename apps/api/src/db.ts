import pg from "pg";

const connectionString = process.env.DATABASE_URL;

// One shared pool for the whole process. Connections are opened lazily,
// so the server can start even if Postgres is not running yet.
export const pool = connectionString
  ? new pg.Pool({ connectionString, max: 10 })
  : null;

export async function checkDatabase(): Promise<{ ok: boolean; error?: string }> {
  if (!pool) {
    return { ok: false, error: "DATABASE_URL is not set" };
  }
  try {
    await pool.query("SELECT 1");
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "unknown error" };
  }
}
