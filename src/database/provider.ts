/**
 * Reusable database provider. Presents the same low-level interface on both
 * native (Capacitor SQLite) and web (sql.js persisted to localStorage), so
 * every repository is storage-agnostic.
 *
 * Never import this file from server-side code — it touches browser globals
 * during initialisation. All calls happen after mount from the client shell.
 */
import type {
  SQLiteConnection,
  SQLiteDBConnection,
} from "@capacitor-community/sqlite";
import type { Database as SqlJsDatabase, SqlJsStatic } from "sql.js";

import { isNativePlatform, isBrowser } from "@/utils/platform";
import { DB_NAME, MIGRATIONS } from "./schema";

export type SqlValue = string | number | null;

export interface Database {
  run(sql: string, params?: SqlValue[]): Promise<void>;
  all<T = Record<string, unknown>>(sql: string, params?: SqlValue[]): Promise<T[]>;
  get<T = Record<string, unknown>>(sql: string, params?: SqlValue[]): Promise<T | undefined>;
  transaction(fn: (tx: Database) => Promise<void>): Promise<void>;
}

let dbPromise: Promise<Database> | null = null;

export function getDatabase(): Promise<Database> {
  if (!dbPromise) dbPromise = initDatabase();
  return dbPromise;
}

/** Testing / restore hooks may want a fresh handle. */
export function resetDatabase(): void {
  dbPromise = null;
}

async function initDatabase(): Promise<Database> {
  if (!isBrowser()) {
    throw new Error("Database can only be initialised in a browser context");
  }
  const db = isNativePlatform() ? await createNativeDatabase() : await createWebDatabase();
  await runMigrations(db);
  return db;
}

async function runMigrations(db: Database): Promise<void> {
  await db.run(
    `CREATE TABLE IF NOT EXISTS schema_migrations (version INTEGER PRIMARY KEY NOT NULL, applied_at TEXT NOT NULL)`,
  );
  const applied = await db.all<{ version: number }>(
    `SELECT version FROM schema_migrations ORDER BY version ASC`,
  );
  const done = new Set(applied.map((r) => r.version));
  for (const migration of MIGRATIONS) {
    if (done.has(migration.version)) continue;
    await db.transaction(async (tx) => {
      for (const statement of migration.statements) {
        await tx.run(statement);
      }
      await tx.run(`INSERT INTO schema_migrations (version, applied_at) VALUES (?, ?)`, [
        migration.version,
        new Date().toISOString(),
      ]);
    });
  }
}

// ============================================================
// Native (Android / iOS) implementation
// ============================================================
async function createNativeDatabase(): Promise<Database> {
  const { CapacitorSQLite, SQLiteConnection } = await import("@capacitor-community/sqlite");
  const connection = new SQLiteConnection(CapacitorSQLite) as SQLiteConnection;
  const isConn = (await connection.isConnection(DB_NAME, false)).result;
  const db: SQLiteDBConnection = isConn
    ? await connection.retrieveConnection(DB_NAME, false)
    : await connection.createConnection(DB_NAME, false, "no-encryption", 1, false);
  await db.open();
  return wrapNativeDatabase(db);
}

function wrapNativeDatabase(db: SQLiteDBConnection): Database {
  const run = async (sql: string, params: SqlValue[] = []): Promise<void> => {
    await db.run(sql, params as unknown as (string | number | null)[]);
  };
  const all = async <T,>(sql: string, params: SqlValue[] = []): Promise<T[]> => {
    const res = await db.query(sql, params as unknown as (string | number | null)[]);
    return (res.values ?? []) as T[];
  };
  const get = async <T,>(sql: string, params: SqlValue[] = []): Promise<T | undefined> => {
    const rows = await all<T>(sql, params);
    return rows[0];
  };
  const transaction = async (fn: (tx: Database) => Promise<void>) => {
    await db.beginTransaction();
    try {
      await fn({ run, all, get, transaction });
      await db.commitTransaction();
    } catch (err) {
      await db.rollbackTransaction().catch(() => undefined);
      throw err;
    }
  };
  return { run, all, get, transaction };
}

// ============================================================
// Web implementation (sql.js persisted to localStorage)
// ============================================================
const WEB_STORAGE_KEY = `${DB_NAME}::sqlite`;
const SQLJS_CDN = "https://sql.js.org/dist/";

async function createWebDatabase(): Promise<Database> {
  const initSqlJs = (await import("sql.js")).default as (opts: {
    locateFile?: (file: string) => string;
  }) => Promise<SqlJsStatic>;
  const SQL = await initSqlJs({ locateFile: (file) => `${SQLJS_CDN}${file}` });
  const existing = readSnapshot();
  const db: SqlJsDatabase = existing ? new SQL.Database(existing) : new SQL.Database();
  db.exec("PRAGMA foreign_keys = ON;");
  return wrapWebDatabase(db);
}

function readSnapshot(): Uint8Array | null {
  try {
    const raw = localStorage.getItem(WEB_STORAGE_KEY);
    if (!raw) return null;
    const binary = atob(raw);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  } catch {
    return null;
  }
}

function writeSnapshot(db: SqlJsDatabase): void {
  try {
    const bytes = db.export();
    let binary = "";
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode.apply(null, Array.from(bytes.subarray(i, i + chunk)));
    }
    localStorage.setItem(WEB_STORAGE_KEY, btoa(binary));
  } catch (err) {
    console.error("[db] failed to persist web snapshot", err);
  }
}

function wrapWebDatabase(db: SqlJsDatabase): Database {
  let inTransaction = false;
  const run = async (sql: string, params: SqlValue[] = []): Promise<void> => {
    const stmt = db.prepare(sql);
    try {
      stmt.run(params as unknown as (string | number | null | Uint8Array)[]);
    } finally {
      stmt.free();
    }
    if (!inTransaction) writeSnapshot(db);
  };
  const all = async <T,>(sql: string, params: SqlValue[] = []): Promise<T[]> => {
    const stmt = db.prepare(sql);
    try {
      stmt.bind(params as unknown as (string | number | null | Uint8Array)[]);
      const rows: T[] = [];
      while (stmt.step()) {
        rows.push(stmt.getAsObject() as unknown as T);
      }
      return rows;
    } finally {
      stmt.free();
    }
  };
  const get = async <T,>(sql: string, params: SqlValue[] = []): Promise<T | undefined> => {
    const rows = await all<T>(sql, params);
    return rows[0];
  };
  const transaction = async (fn: (tx: Database) => Promise<void>) => {
    if (inTransaction) {
      await fn({ run, all, get, transaction });
      return;
    }
    inTransaction = true;
    db.exec("BEGIN");
    try {
      await fn({ run, all, get, transaction });
      db.exec("COMMIT");
      writeSnapshot(db);
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    } finally {
      inTransaction = false;
    }
  };
  return { run, all, get, transaction };
}