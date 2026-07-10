/**
 * Central repository registry. All UI/service code imports from here — never
 * from a concrete SQLite implementation. To swap in Supabase or Firebase in
 * the future, add new classes that implement the same interfaces and set
 * them on the exported repository singletons without touching any screen.
 */
import { SqliteAttendanceRepository } from "./sqlite/AttendanceRepository";
import { SqliteBackupRepository } from "./sqlite/BackupRepository";
import { SqliteMechanicRepository } from "./sqlite/MechanicRepository";
import { SqliteProfileRepository } from "./sqlite/ProfileRepository";
import { SqliteSessionRepository } from "./sqlite/SessionRepository";
import type {
  IAttendanceRepository,
  IBackupRepository,
  IMechanicRepository,
  IProfileRepository,
  ISessionRepository,
} from "./types";

export const profileRepository: IProfileRepository = new SqliteProfileRepository();
export const mechanicRepository: IMechanicRepository = new SqliteMechanicRepository();
export const sessionRepository: ISessionRepository = new SqliteSessionRepository();
export const attendanceRepository: IAttendanceRepository = new SqliteAttendanceRepository();
export const backupRepository: IBackupRepository = new SqliteBackupRepository();

export type {
  IAttendanceRepository,
  IBackupRepository,
  IMechanicRepository,
  IProfileRepository,
  ISessionRepository,
} from "./types";
export { emitDataChanged, useDataVersion } from "./events";