import { getDatabase } from "@/database/provider";
import type { FloorProfile } from "@/models";
import { nowISO, uid } from "@/utils/uid";
import { emitDataChanged } from "../events";
import type { IProfileRepository } from "../types";
import { mapProfile, type FloorProfileRow } from "./mappers";

export class SqliteProfileRepository implements IProfileRepository {
  async get(): Promise<FloorProfile | undefined> {
    const db = await getDatabase();
    const row = await db.get<FloorProfileRow>(
      `SELECT * FROM floor_profile WHERE deleted_at IS NULL ORDER BY updated_at DESC LIMIT 1`,
    );
    return row ? mapProfile(row) : undefined;
  }

  async upsert(patch: Partial<FloorProfile>): Promise<FloorProfile> {
    const db = await getDatabase();
    const existing = await this.get();
    const now = nowISO();
    const next: FloorProfile = {
      id: existing?.id ?? uid(),
      floor_number: patch.floor_number ?? existing?.floor_number ?? "",
      supervisor_name: patch.supervisor_name ?? existing?.supervisor_name ?? "",
      supervisor_card: patch.supervisor_card ?? existing?.supervisor_card ?? "",
      phone: patch.phone ?? existing?.phone,
      language: patch.language ?? existing?.language ?? "en",
      theme: patch.theme ?? existing?.theme ?? "system",
      created_at: existing?.created_at ?? now,
      updated_at: now,
    };
    await db.run(
      `INSERT INTO floor_profile
         (id, floor_number, supervisor_name, supervisor_card, phone, language, theme, created_at, updated_at, deleted_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)
       ON CONFLICT(id) DO UPDATE SET
         floor_number = excluded.floor_number,
         supervisor_name = excluded.supervisor_name,
         supervisor_card = excluded.supervisor_card,
         phone = excluded.phone,
         language = excluded.language,
         theme = excluded.theme,
         updated_at = excluded.updated_at,
         deleted_at = NULL`,
      [
        next.id,
        next.floor_number,
        next.supervisor_name,
        next.supervisor_card,
        next.phone ?? null,
        next.language,
        next.theme,
        next.created_at,
        next.updated_at,
      ],
    );
    emitDataChanged();
    return next;
  }
}