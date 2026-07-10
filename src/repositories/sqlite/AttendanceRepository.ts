import { getDatabase, type Database } from "@/database/provider";
import type { Attendance } from "@/models";
import { nowISO, uid } from "@/utils/uid";
import { emitDataChanged } from "../events";
import type { IAttendanceRepository } from "../types";
import { mapAttendance, toBit, type AttendanceRow } from "./mappers";

export class SqliteAttendanceRepository implements IAttendanceRepository {
  async listAll(): Promise<Attendance[]> {
    const db = await getDatabase();
    const rows = await db.all<AttendanceRow>(`SELECT * FROM attendance WHERE deleted_at IS NULL`);
    return rows.map(mapAttendance);
  }

  async listBySession(sessionId: string): Promise<Attendance[]> {
    const db = await getDatabase();
    const rows = await db.all<AttendanceRow>(
      `SELECT * FROM attendance WHERE session_id = ? AND deleted_at IS NULL`,
      [sessionId],
    );
    return rows.map(mapAttendance);
  }

  async upsert(
    input: Omit<Attendance, "id" | "created_at" | "updated_at" | "deleted_at"> & { id?: string },
  ): Promise<Attendance> {
    const db = await getDatabase();
    const now = nowISO();
    const existing = input.id
      ? await db.get<AttendanceRow>(`SELECT * FROM attendance WHERE id = ?`, [input.id])
      : await db.get<AttendanceRow>(
          `SELECT * FROM attendance WHERE session_id = ? AND mechanic_id = ? LIMIT 1`,
          [input.session_id, input.mechanic_id],
        );
    const record: Attendance = {
      id: existing?.id ?? input.id ?? uid(),
      session_id: input.session_id,
      mechanic_id: input.mechanic_id,
      is_present: input.is_present,
      stayed_after_regular_leave: input.stayed_after_regular_leave,
      working_until: input.working_until,
      exit_time: input.exit_time,
      created_at: existing?.created_at ?? now,
      updated_at: now,
    };
    await writeAttendance(db, record);
    emitDataChanged();
    return record;
  }

  async upsertMany(rows: Attendance[]): Promise<void> {
    if (rows.length === 0) return;
    const db = await getDatabase();
    const now = nowISO();
    await db.transaction(async (tx) => {
      for (const row of rows) {
        await writeAttendance(tx, { ...row, updated_at: row.updated_at || now });
      }
    });
    emitDataChanged();
  }
}

async function writeAttendance(db: Database, record: Attendance): Promise<void> {
  await db.run(
    `INSERT INTO attendance
       (id, session_id, mechanic_id, is_present, stayed_after_regular_leave,
        working_until, exit_time, created_at, updated_at, deleted_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)
     ON CONFLICT(id) DO UPDATE SET
       session_id = excluded.session_id,
       mechanic_id = excluded.mechanic_id,
       is_present = excluded.is_present,
       stayed_after_regular_leave = excluded.stayed_after_regular_leave,
       working_until = excluded.working_until,
       exit_time = excluded.exit_time,
       updated_at = excluded.updated_at,
       deleted_at = NULL`,
    [
      record.id,
      record.session_id,
      record.mechanic_id,
      toBit(record.is_present),
      toBit(record.stayed_after_regular_leave),
      record.working_until ?? null,
      record.exit_time ?? null,
      record.created_at,
      record.updated_at,
    ],
  );
}