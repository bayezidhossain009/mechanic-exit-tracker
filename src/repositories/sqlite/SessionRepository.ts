import { getDatabase } from "@/database/provider";
import type { DailySession } from "@/models";
import { nowISO, uid } from "@/utils/uid";
import { emitDataChanged } from "../events";
import type { ISessionRepository } from "../types";
import { mapSession, type SessionRow } from "./mappers";

export class SqliteSessionRepository implements ISessionRepository {
  async list(): Promise<DailySession[]> {
    const db = await getDatabase();
    const rows = await db.all<SessionRow>(
      `SELECT * FROM daily_sessions WHERE deleted_at IS NULL ORDER BY date DESC`,
    );
    return rows.map(mapSession);
  }

  async listAll(): Promise<DailySession[]> {
    const db = await getDatabase();
    const rows = await db.all<SessionRow>(`SELECT * FROM daily_sessions ORDER BY date DESC`);
    return rows.map(mapSession);
  }

  async get(id: string): Promise<DailySession | undefined> {
    const db = await getDatabase();
    const row = await db.get<SessionRow>(`SELECT * FROM daily_sessions WHERE id = ?`, [id]);
    return row ? mapSession(row) : undefined;
  }

  async getByDate(date: string): Promise<DailySession | undefined> {
    const db = await getDatabase();
    const row = await db.get<SessionRow>(
      `SELECT * FROM daily_sessions WHERE date = ? AND deleted_at IS NULL LIMIT 1`,
      [date],
    );
    return row ? mapSession(row) : undefined;
  }

  async upsert(
    input: Omit<DailySession, "id" | "created_at" | "updated_at" | "deleted_at"> & { id?: string },
  ): Promise<DailySession> {
    const db = await getDatabase();
    const now = nowISO();
    const existing = input.id ? await this.get(input.id) : await this.getByDate(input.date);
    const next: DailySession = {
      id: existing?.id ?? input.id ?? uid(),
      date: input.date,
      regular_leave_time: input.regular_leave_time,
      final_leave_time: input.final_leave_time,
      remark: input.remark,
      created_at: existing?.created_at ?? now,
      updated_at: now,
    };
    await db.run(
      `INSERT INTO daily_sessions
         (id, date, regular_leave_time, final_leave_time, remark, created_at, updated_at, deleted_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, NULL)
       ON CONFLICT(id) DO UPDATE SET
         date = excluded.date,
         regular_leave_time = excluded.regular_leave_time,
         final_leave_time = excluded.final_leave_time,
         remark = excluded.remark,
         updated_at = excluded.updated_at,
         deleted_at = NULL`,
      [
        next.id,
        next.date,
        next.regular_leave_time,
        next.final_leave_time,
        next.remark ?? null,
        next.created_at,
        next.updated_at,
      ],
    );
    emitDataChanged();
    return next;
  }
}