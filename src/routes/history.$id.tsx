import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { ArrowLeft, Pencil, Check, X, Clock, Lock } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { MechanicAvatar } from "@/components/MechanicAvatar";
import { useRepoQuery } from "@/hooks/use-repo-query";
import type { Attendance } from "@/models";
import {
  attendanceRepository,
  mechanicRepository,
  sessionRepository,
} from "@/repositories";
import { formatDateLong, to12h, todayISO } from "@/lib/time";
import { uid } from "@/utils/uid";

export const Route = createFileRoute("/history/$id")({
  component: HistoryDetail,
});

function isSessionEditable(sessionDate: string): boolean {
  const today = todayISO();
  if (sessionDate === today) return true;
  const d = new Date(today + "T00:00:00");
  d.setDate(d.getDate() - 1);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return sessionDate === `${y}-${m}-${day}`;
}

function HistoryDetail() {
  const { id } = Route.useParams();
  const { t, i18n } = useTranslation();

  const session = useRepoQuery(() => sessionRepository.get(id), [id]);
  const attendance = useRepoQuery(() => attendanceRepository.listBySession(id), [id]);
  const mechanics = useRepoQuery(() => mechanicRepository.list(), []);

  const [editing, setEditing] = useState(false);
  const [regular, setRegular] = useState("");
  const [finalT, setFinalT] = useState("");
  const [remark, setRemark] = useState("");
  const [rows, setRows] = useState<Attendance[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (session) {
      setRegular(session.regular_leave_time);
      setFinalT(session.final_leave_time);
      setRemark(session.remark ?? "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.id]);

  useEffect(() => {
    if (!editing || !mechanics || !session) return;
    const byMech = new Map((attendance ?? []).map((a) => [a.mechanic_id, a]));
    const now = new Date().toISOString();
    const merged: Attendance[] = mechanics.map((m) => {
      const ex = byMech.get(m.id);
      return (
        ex ?? {
          id: uid(),
          session_id: session.id,
          mechanic_id: m.id,
          is_present: false,
          stayed_after_regular_leave: false,
          exit_time: undefined,
          working_until: undefined,
          created_at: now,
          updated_at: now,
        }
      );
    });
    setRows(merged);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing, mechanics, attendance, session?.id]);

  const mechMap = useMemo(() => new Map((mechanics ?? []).map((m) => [m.id, m])), [mechanics]);

  if (!session) {
    return (
      <AppShell title={t("history.title")}>
        <div className="text-muted-foreground">{t("common.loading")}</div>
      </AppShell>
    );
  }

  const present = (attendance ?? []).filter((a) => a.is_present).length;
  const stayed = (attendance ?? []).filter((a) => a.is_present && a.stayed_after_regular_leave).length;
  const absent = (mechanics?.length ?? 0) - present;
  const editable = isSessionEditable(session.date);

  function updateRow(mechId: string, patch: Partial<Attendance>) {
    setRows((prev) => prev.map((r) => (r.mechanic_id === mechId ? { ...r, ...patch } : r)));
  }

  async function saveEdits() {
    if (!session) return;
    setSaving(true);
    try {
      await sessionRepository.upsert({
        id: session.id,
        date: session.date,
        regular_leave_time: regular,
        final_leave_time: finalT,
        remark: remark.trim() || undefined,
      });
      const now = new Date().toISOString();
      const clean = rows.map((r) => ({
        ...r,
        stayed_after_regular_leave: r.is_present ? r.stayed_after_regular_leave : false,
        exit_time: r.is_present ? r.exit_time : undefined,
        working_until: undefined,
        updated_at: now,
      }));
      await attendanceRepository.upsertMany(clean);
      toast.success("Changes saved");
      setEditing(false);
    } catch (e) {
      console.error(e);
      toast.error("Failed to save");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppShell title={t("history.title")}>
      <div className="flex items-center justify-between mb-3">
        <Link to="/history" className="inline-flex items-center gap-1 text-sm text-muted-foreground">
          <ArrowLeft size={16} /> {t("common.back")}
        </Link>
        {editable ? (
          !editing ? (
            <button
              onClick={() => setEditing(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 text-primary px-3 py-1.5 text-xs font-medium"
            >
              <Pencil size={12} /> {t("common.edit")}
            </button>
          ) : (
            <div className="flex gap-2">
              <button
                onClick={() => setEditing(false)}
                className="inline-flex items-center gap-1 rounded-full border border-input px-3 py-1.5 text-xs"
              >
                <X size={12} /> {t("common.cancel")}
              </button>
              <button
                onClick={saveEdits}
                disabled={saving}
                className="inline-flex items-center gap-1 rounded-full bg-primary text-primary-foreground px-3 py-1.5 text-xs font-medium disabled:opacity-60"
              >
                <Check size={12} /> {saving ? "..." : t("common.save")}
              </button>
            </div>
          )
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full bg-muted text-muted-foreground px-3 py-1.5 text-[11px]">
            <Lock size={11} /> Locked
          </span>
        )}
      </div>

      <div className="card-surface p-5 space-y-2">
        <div className="text-lg font-semibold">{formatDateLong(session.date, i18n.language)}</div>
        {editing ? (
          <div className="space-y-2 text-sm">
            <TimeEdit label={t("dashboard.regularLeave")} value={regular} onChange={setRegular} />
            <TimeEdit label={t("dashboard.finalLeave")} value={finalT} onChange={setFinalT} />
            <label className="block">
              <span className="text-xs text-muted-foreground">Remark</span>
              <textarea
                value={remark}
                onChange={(e) => setRemark(e.target.value)}
                rows={2}
                className="w-full mt-1 rounded-lg border border-input bg-background px-3 py-2 text-sm"
              />
            </label>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <Row label={t("dashboard.regularLeave")} value={to12h(session.regular_leave_time)} />
              <Row label={t("dashboard.finalLeave")} value={to12h(session.final_leave_time)} />
              <Row label={t("dashboard.present")} value={String(present)} />
              <Row label={t("dashboard.absent")} value={String(absent)} />
              <Row label={t("dashboard.stayed")} value={String(stayed)} />
            </div>
            {session.remark && (
              <div className="pt-2 border-t border-border text-sm">
                <div className="text-muted-foreground text-xs">Remark</div>
                <div>{session.remark}</div>
              </div>
            )}
          </>
        )}
      </div>

      {editing ? (
        <ul className="mt-4 space-y-2">
          {rows.map((r) => {
            const m = mechMap.get(r.mechanic_id);
            if (!m) return null;
            return (
              <li key={r.id} className={`card-surface p-3 ${r.is_present ? "" : "opacity-70"}`}>
                <div className="flex items-center gap-3">
                  <MechanicAvatar src={m.photo_uri} name={m.name} />
                  <div className="flex-1 min-w-0">
                    <div className="font-medium truncate">{m.name}</div>
                    <div className="text-xs text-muted-foreground truncate">#{m.card_number}</div>
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs">
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-primary"
                      checked={r.is_present}
                      onChange={(e) => updateRow(r.mechanic_id, { is_present: e.target.checked })}
                    />
                    Present
                  </label>
                </div>
                {r.is_present && (
                  <div className="mt-3 space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => updateRow(r.mechanic_id, { stayed_after_regular_leave: false })}
                        className={`rounded-lg border-2 p-2 text-xs ${
                          !r.stayed_after_regular_leave ? "border-primary bg-primary/10" : "border-input"
                        }`}
                      >
                        {t("session.wentHome")}
                      </button>
                      <button
                        type="button"
                        onClick={() => updateRow(r.mechanic_id, { stayed_after_regular_leave: true })}
                        className={`rounded-lg border-2 p-2 text-xs ${
                          r.stayed_after_regular_leave ? "border-primary bg-primary/10" : "border-input"
                        }`}
                      >
                        {t("session.stayed")}
                      </button>
                    </div>
                    <label className="block">
                      <span className="flex items-center gap-1 text-[11px] text-muted-foreground mb-1">
                        <Clock size={11} /> {t("session.exitTime")}
                      </span>
                      <div className="flex items-center gap-2">
                        <input
                          type="time"
                          value={r.exit_time ?? ""}
                          onChange={(e) => updateRow(r.mechanic_id, { exit_time: e.target.value || undefined })}
                          className="flex-1 rounded-lg border border-input bg-background px-3 py-1.5 text-sm"
                        />
                        <span className="text-xs font-medium min-w-[64px] text-right">
                          {r.exit_time ? to12h(r.exit_time) : "—"}
                        </span>
                      </div>
                    </label>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <ul className="mt-4 space-y-2">
          {(attendance ?? []).map((a) => {
            const m = mechMap.get(a.mechanic_id);
            if (!m) return null;
            return (
              <li key={a.id} className="card-surface p-3 flex items-center gap-3">
                <MechanicAvatar src={m.photo_uri} name={m.name} />
                <div className="flex-1 min-w-0">
                  <div className="font-medium truncate">{m.name}</div>
                  <div className="text-xs text-muted-foreground truncate">#{m.card_number}</div>
                  {a.is_present ? (
                    <div className="text-xs mt-1">
                      <span
                        className={
                          a.stayed_after_regular_leave ? "text-primary font-medium" : "text-muted-foreground"
                        }
                      >
                        {a.stayed_after_regular_leave ? t("session.stayed") : t("session.wentHome")}
                      </span>
                      {a.exit_time && (
                        <>
                          {" "}
                          · {t("session.exitTime")}: <b>{to12h(a.exit_time)}</b>
                        </>
                      )}
                    </div>
                  ) : (
                    <div className="text-xs mt-1 text-destructive font-medium">{t("common.absent")}</div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </AppShell>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-surface border border-border px-3 py-2">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="font-medium">{value}</div>
    </div>
  );
}

function TimeEdit({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="block">
      <span className="text-xs text-muted-foreground">{label}</span>
      <div className="flex items-center gap-2 mt-1">
        <input
          type="time"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="flex-1 rounded-lg border border-input bg-background px-3 py-2 text-sm"
        />
        <span className="text-sm font-medium min-w-[70px] text-right">{value ? to12h(value) : "—"}</span>
      </div>
    </label>
  );
}