import type {
  Attendance,
  DailySession,
  FloorProfile,
  LanguageCode,
  Mechanic,
  ThemeMode,
} from "@/models";

/** SQLite has no boolean type — persist as 0/1. */
export const toBit = (b: boolean): number => (b ? 1 : 0);
export const fromBit = (n: unknown): boolean => Number(n) === 1;

export interface FloorProfileRow {
  id: string;
  floor_number: string;
  supervisor_name: string;
  supervisor_card: string;
  phone: string | null;
  language: string;
  theme: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export function mapProfile(r: FloorProfileRow): FloorProfile {
  return {
    id: r.id,
    floor_number: r.floor_number,
    supervisor_name: r.supervisor_name,
    supervisor_card: r.supervisor_card,
    phone: r.phone ?? undefined,
    language: (r.language === "bn" ? "bn" : "en") as LanguageCode,
    theme: (r.theme === "light" || r.theme === "dark" ? r.theme : "system") as ThemeMode,
    created_at: r.created_at,
    updated_at: r.updated_at,
    deleted_at: r.deleted_at ?? undefined,
  };
}

export interface MechanicRow {
  id: string;
  name: string;
  card_number: string;
  phone: string | null;
  designation: string | null;
  photo_uri: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export function mapMechanic(r: MechanicRow): Mechanic {
  return {
    id: r.id,
    name: r.name,
    card_number: r.card_number,
    phone: r.phone ?? undefined,
    designation: r.designation ?? undefined,
    photo_uri: r.photo_uri ?? undefined,
    created_at: r.created_at,
    updated_at: r.updated_at,
    deleted_at: r.deleted_at ?? undefined,
  };
}

export interface SessionRow {
  id: string;
  date: string;
  regular_leave_time: string;
  final_leave_time: string;
  remark: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export function mapSession(r: SessionRow): DailySession {
  return {
    id: r.id,
    date: r.date,
    regular_leave_time: r.regular_leave_time,
    final_leave_time: r.final_leave_time,
    remark: r.remark ?? undefined,
    created_at: r.created_at,
    updated_at: r.updated_at,
    deleted_at: r.deleted_at ?? undefined,
  };
}

export interface AttendanceRow {
  id: string;
  session_id: string;
  mechanic_id: string;
  is_present: number;
  stayed_after_regular_leave: number;
  working_until: string | null;
  exit_time: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export function mapAttendance(r: AttendanceRow): Attendance {
  return {
    id: r.id,
    session_id: r.session_id,
    mechanic_id: r.mechanic_id,
    is_present: fromBit(r.is_present),
    stayed_after_regular_leave: fromBit(r.stayed_after_regular_leave),
    working_until: r.working_until ?? undefined,
    exit_time: r.exit_time ?? undefined,
    created_at: r.created_at,
    updated_at: r.updated_at,
    deleted_at: r.deleted_at ?? undefined,
  };
}