import { getDatabase } from "@/database/provider";
import type { Mechanic } from "@/models";
import { nowISO, uid } from "@/utils/uid";
import { emitDataChanged } from "../events";
import type { IMechanicRepository } from "../types";
import { mapMechanic, type MechanicRow } from "./mappers";

export class SqliteMechanicRepository implements IMechanicRepository {
  async list(): Promise<Mechanic[]> {
    const db = await getDatabase();
    const rows = await db.all<MechanicRow>(
      `SELECT * FROM mechanics WHERE deleted_at IS NULL ORDER BY name COLLATE NOCASE ASC`,
    );
    return rows.map(mapMechanic);
  }

  async listAll(): Promise<Mechanic[]> {
    const db = await getDatabase();
    const rows = await db.all<MechanicRow>(`SELECT * FROM mechanics ORDER BY name COLLATE NOCASE ASC`);
    return rows.map(mapMechanic);
  }

  async get(id: string): Promise<Mechanic | undefined> {
    const db = await getDatabase();
    const row = await db.get<MechanicRow>(`SELECT * FROM mechanics WHERE id = ?`, [id]);
    return row ? mapMechanic(row) : undefined;
  }

  async create(
    input: Omit<Mechanic, "id" | "created_at" | "updated_at" | "deleted_at">,
  ): Promise<Mechanic> {
    const db = await getDatabase();
    const now = nowISO();
    const record: Mechanic = { ...input, id: uid(), created_at: now, updated_at: now };
    await db.run(
      `INSERT INTO mechanics
         (id, name, card_number, phone, designation, photo_uri, created_at, updated_at, deleted_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
      [
        record.id,
        record.name,
        record.card_number,
        record.phone ?? null,
        record.designation ?? null,
        record.photo_uri ?? null,
        record.created_at,
        record.updated_at,
      ],
    );
    emitDataChanged();
    return record;
  }

  async update(id: string, patch: Partial<Mechanic>): Promise<void> {
    const existing = await this.get(id);
    if (!existing) return;
    const merged: Mechanic = { ...existing, ...patch, id, updated_at: nowISO() };
    const db = await getDatabase();
    await db.run(
      `UPDATE mechanics SET
         name = ?, card_number = ?, phone = ?, designation = ?, photo_uri = ?,
         updated_at = ?
       WHERE id = ?`,
      [
        merged.name,
        merged.card_number,
        merged.phone ?? null,
        merged.designation ?? null,
        merged.photo_uri ?? null,
        merged.updated_at,
        id,
      ],
    );
    emitDataChanged();
  }

  async remove(id: string): Promise<void> {
    const db = await getDatabase();
    const now = nowISO();
    await db.run(`UPDATE mechanics SET deleted_at = ?, updated_at = ? WHERE id = ?`, [now, now, id]);
    emitDataChanged();
  }
}