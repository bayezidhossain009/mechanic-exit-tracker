/**
 * Domain models shared across the app.
 *
 * These interfaces are the ONLY shape that flows between UI, services and
 * repositories. Storage-specific fields (SQL columns, rows) never leak
 * above the repository layer.
 */

export type LanguageCode = "en" | "bn";
export type ThemeMode = "light" | "dark" | "system";

export interface Timestamped {
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
}

export interface FloorProfile extends Timestamped {
  id: string;
  floor_number: string;
  supervisor_name: string;
  supervisor_card: string;
  phone?: string;
  language: LanguageCode;
  theme: ThemeMode;
}

export interface Mechanic extends Timestamped {
  id: string;
  name: string;
  card_number: string;
  phone?: string;
  designation?: string;
  /**
   * Location of the mechanic's photo. On Android this is a file:// URI in
   * app-internal storage; on web it is a data: URL. Never null when a photo
   * exists, never a blob: URL (those don't survive reloads).
   */
  photo_uri?: string;
}

export interface DailySession extends Timestamped {
  id: string;
  date: string;
  regular_leave_time: string;
  final_leave_time: string;
  remark?: string;
}

export interface Attendance extends Timestamped {
  id: string;
  session_id: string;
  mechanic_id: string;
  is_present: boolean;
  stayed_after_regular_leave: boolean;
  working_until?: string;
  exit_time?: string;
}

export interface BackupPayload {
  version: 1;
  exported_at: string;
  floor_profile: FloorProfile[];
  mechanics: Mechanic[];
  daily_sessions: DailySession[];
  attendance: Attendance[];
}