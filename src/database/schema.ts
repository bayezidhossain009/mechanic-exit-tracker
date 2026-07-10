/**
 * SQL schema for the app. Versioned migrations are applied in order by the
 * SqliteProvider. Each entry represents a schema upgrade — add new entries
 * for future changes rather than editing existing ones.
 */
export interface Migration {
  version: number;
  statements: string[];
}

export const MIGRATIONS: Migration[] = [
  {
    version: 1,
    statements: [
      `CREATE TABLE IF NOT EXISTS floor_profile (
         id TEXT PRIMARY KEY NOT NULL,
         floor_number TEXT NOT NULL DEFAULT '',
         supervisor_name TEXT NOT NULL DEFAULT '',
         supervisor_card TEXT NOT NULL DEFAULT '',
         phone TEXT,
         language TEXT NOT NULL DEFAULT 'en',
         theme TEXT NOT NULL DEFAULT 'system',
         created_at TEXT NOT NULL,
         updated_at TEXT NOT NULL,
         deleted_at TEXT
       )`,
      `CREATE TABLE IF NOT EXISTS mechanics (
         id TEXT PRIMARY KEY NOT NULL,
         name TEXT NOT NULL,
         card_number TEXT NOT NULL,
         phone TEXT,
         designation TEXT,
         photo_uri TEXT,
         created_at TEXT NOT NULL,
         updated_at TEXT NOT NULL,
         deleted_at TEXT
       )`,
      `CREATE INDEX IF NOT EXISTS idx_mechanics_card ON mechanics(card_number)`,
      `CREATE INDEX IF NOT EXISTS idx_mechanics_deleted ON mechanics(deleted_at)`,
      `CREATE INDEX IF NOT EXISTS idx_mechanics_name ON mechanics(name)`,
      `CREATE TABLE IF NOT EXISTS daily_sessions (
         id TEXT PRIMARY KEY NOT NULL,
         date TEXT NOT NULL,
         regular_leave_time TEXT NOT NULL,
         final_leave_time TEXT NOT NULL,
         remark TEXT,
         created_at TEXT NOT NULL,
         updated_at TEXT NOT NULL,
         deleted_at TEXT
       )`,
      `CREATE INDEX IF NOT EXISTS idx_sessions_date ON daily_sessions(date)`,
      `CREATE INDEX IF NOT EXISTS idx_sessions_deleted ON daily_sessions(deleted_at)`,
      `CREATE TABLE IF NOT EXISTS attendance (
         id TEXT PRIMARY KEY NOT NULL,
         session_id TEXT NOT NULL,
         mechanic_id TEXT NOT NULL,
         is_present INTEGER NOT NULL DEFAULT 0,
         stayed_after_regular_leave INTEGER NOT NULL DEFAULT 0,
         working_until TEXT,
         exit_time TEXT,
         created_at TEXT NOT NULL,
         updated_at TEXT NOT NULL,
         deleted_at TEXT,
         FOREIGN KEY (session_id) REFERENCES daily_sessions(id) ON DELETE CASCADE,
         FOREIGN KEY (mechanic_id) REFERENCES mechanics(id) ON DELETE CASCADE,
         UNIQUE (session_id, mechanic_id)
       )`,
      `CREATE INDEX IF NOT EXISTS idx_attendance_session ON attendance(session_id)`,
      `CREATE INDEX IF NOT EXISTS idx_attendance_mechanic ON attendance(mechanic_id)`,
    ],
  },
];

export const DB_NAME = "mechanic_exit_tracker";