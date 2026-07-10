import { getDatabase } from "@/database/provider";
import type { BackupPayload } from "@/models";
import { nowISO } from "@/utils/uid";
import { emitDataChanged } from "../events";
import type { IBackupRepository } from "../types";
import {
  mapAttendance,
  mapMechanic,
  mapProfile,
  mapSession,
  toBit,
  type AttendanceRow,
  type FloorProfileRow,
  type MechanicRow,
  type SessionRow,
} from "./mappers";

export class SqliteBackupRepository implements IBackupRepository {
  async export(): Promise<BackupPayload> {
    const db = await getDatabase();
    const [fp, mech, sess, att] = await Promise.all([
      db.all<FloorProfileRow>(`SELECT * FROM floor_profile`),
      db.all<MechanicRow>(`SELECT * FROM mechanics`),
      db.all<SessionRow>(`SELECT * FROM daily_sessions`),
      db.all<AttendanceRow>(`SELECT * FROM attendance`),
    ]);
    return {
      version: 1,
      exported_at: nowISO(),
      floor_profile: fp.map(mapProfile),
      mechanics: mech.map(mapMechanic),
      daily_sessions: sess.map(mapSession),
      attendance: att.map(mapAttendance),
    };
  }

  async restore(payload: BackupPayload): Promise<void> {
    if (!payload || payload.version !== 1) {
      throw new Error("Invalid backup file");
    }
    const db = await getDatabase();
    await db.transaction(async (tx) => {
      await tx.run(`DELETE FROM attendance`);
      await tx.run(`DELETE FROM daily_sessions`);
      await tx.run(`DELETE FROM mechanics`);
      await tx.run(`DELETE FROM floor_profile`);

      for (const p of payload.floor_profile ?? []) {
        await tx.run(
          `INSERT INTO floor_profile
             (id, floor_number, supervisor_name, supervisor_card, phone, language, theme,
              created_at, updated_at, deleted_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            p.id,
            p.floor_number,
            p.supervisor_name,
            p.supervisor_card,
            p.phone ?? null,
            p.language,
            p.theme,
            p.created_at,
            p.updated_at,
            p.deleted_at ?? null,
          ],
        );
      }
      for (const m of payload.mechanics ?? []) {
        await tx.run(
          `INSERT INTO mechanics
             (id, name, card_number, phone, designation, photo_uri, created_at, updated_at, deleted_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            m.id,
            m.name,
            m.card_number,
            m.phone ?? null,
            m.designation ?? null,
            m.photo_uri ?? null,
            m.created_at,
            m.updated_at,
            m.deleted_at ?? null,
          ],
        );
      }
      for (const s of payload.daily_sessions ?? []) {
        await tx.run(
          `INSERT INTO daily_sessions
             (id, date, regular_leave_time, final_leave_time, remark,
              created_at, updated_at, deleted_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            s.id,
            s.date,
            s.regular_leave_time,
            s.final_leave_time,
            s.remark ?? null,
            s.created_at,
            s.updated_at,
            s.deleted_at ?? null,
          ],
        );
      }
      for (const a of payload.attendance ?? []) {
        await tx.run(
          `INSERT INTO attendance
             (id, session_id, mechanic_id, is_present, stayed_after_regular_leave,
              working_until, exit_time, created_at, updated_at, deleted_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            a.id,
            a.session_id,
            a.mechanic_id,
            toBit(a.is_present),
            toBit(a.stayed_after_regular_leave),
            a.working_until ?? null,
            a.exit_time ?? null,
            a.created_at,
            a.updated_at,
            a.deleted_at ?? null,
          ],
        );
      }
    });
    emitDataChanged();
  }
}