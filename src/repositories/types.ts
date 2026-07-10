import type {
  Attendance,
  BackupPayload,
  DailySession,
  FloorProfile,
  Mechanic,
} from "@/models";

/**
 * Repository interfaces. All UI/service code depends on these — never on the
 * concrete SQLite implementation — so a future Supabase or Firebase backend
 * can be added by writing new implementations and swapping them in the
 * registry (src/repositories/index.ts) without touching any screen.
 */

export interface IProfileRepository {
  get(): Promise<FloorProfile | undefined>;
  upsert(patch: Partial<FloorProfile>): Promise<FloorProfile>;
}

export interface IMechanicRepository {
  list(): Promise<Mechanic[]>;
  listAll(): Promise<Mechanic[]>;
  get(id: string): Promise<Mechanic | undefined>;
  create(input: Omit<Mechanic, "id" | "created_at" | "updated_at" | "deleted_at">): Promise<Mechanic>;
  update(id: string, patch: Partial<Mechanic>): Promise<void>;
  remove(id: string): Promise<void>;
}

export interface ISessionRepository {
  list(): Promise<DailySession[]>;
  listAll(): Promise<DailySession[]>;
  get(id: string): Promise<DailySession | undefined>;
  getByDate(date: string): Promise<DailySession | undefined>;
  upsert(
    input: Omit<DailySession, "id" | "created_at" | "updated_at" | "deleted_at"> & { id?: string },
  ): Promise<DailySession>;
}

export interface IAttendanceRepository {
  listAll(): Promise<Attendance[]>;
  listBySession(sessionId: string): Promise<Attendance[]>;
  upsert(
    input: Omit<Attendance, "id" | "created_at" | "updated_at" | "deleted_at"> & { id?: string },
  ): Promise<Attendance>;
  upsertMany(rows: Attendance[]): Promise<void>;
}

export interface IBackupRepository {
  export(): Promise<BackupPayload>;
  restore(payload: BackupPayload): Promise<void>;
}