import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowLeft, FileDown, FileSpreadsheet, FileText, FileJson } from "lucide-react";
import { toast } from "sonner";

import { AppShell } from "@/components/AppShell";
import { useRepoQuery } from "@/hooks/use-repo-query";
import { useProfile } from "@/hooks/use-profile";
import type { Attendance, DailySession, Mechanic } from "@/models";
import {
  attendanceRepository,
  mechanicRepository,
  sessionRepository,
} from "@/repositories";
import { ExportService, type ReportRow, type ReportSummary } from "@/services/ExportService";
import { to12h } from "@/lib/time";

export const Route = createFileRoute("/settings/reports")({
  component: ReportsPage,
});

function ReportsPage() {
  const { t } = useTranslation();
  const { profile } = useProfile();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [generated, setGenerated] = useState<{ rows: ReportRow[]; summary: ReportSummary } | null>(null);

  const sessions = useRepoQuery<DailySession[]>(() => sessionRepository.listAll(), []);
  const attendance = useRepoQuery<Attendance[]>(() => attendanceRepository.listAll(), []);
  const mechanics = useRepoQuery<Mechanic[]>(() => mechanicRepository.listAll(), []);

  function generate() {
    if (!sessions || !attendance || !mechanics) return;
    const inRange = sessions.filter(
      (s) => !s.deleted_at && (!from || s.date >= from) && (!to || s.date <= to),
    );
    inRange.sort((a, b) => a.date.localeCompare(b.date));
    const mechMap = new Map(mechanics.map((m) => [m.id, m]));
    const rows: ReportRow[] = [];
    let present = 0;
    let stayed = 0;
    for (const s of inRange) {
      const atts = attendance.filter((a) => a.session_id === s.id);
      for (const a of atts) {
        const m = mechMap.get(a.mechanic_id);
        if (!m) continue;
        if (a.is_present) present += 1;
        if (a.is_present && a.stayed_after_regular_leave) stayed += 1;
        rows.push({
          date: s.date,
          regular: to12h(s.regular_leave_time),
          final: to12h(s.final_leave_time),
          remark: s.remark ?? "",
          mechanic: m.name,
          card: m.card_number,
          present: a.is_present ? "Yes" : "No",
          stayed: a.is_present && a.stayed_after_regular_leave ? "Yes" : "No",
          exitTime: a.exit_time ? to12h(a.exit_time) : "",
        });
      }
    }
    setGenerated({
      rows,
      summary: { from, to, sessions: inRange.length, present, stayed },
    });
  }

  async function handleExport(kind: "pdf" | "xlsx" | "csv" | "json") {
    if (!generated) return;
    try {
      const { rows, summary } = generated;
      const written =
        kind === "pdf"
          ? await ExportService.pdf(rows, summary, profile)
          : kind === "xlsx"
            ? await ExportService.xlsx(rows, summary)
            : kind === "csv"
              ? await ExportService.csv(rows, summary)
              : await ExportService.json(rows, summary);
      const location = written.relativePath ? `Saved to ${written.relativePath}` : "Downloaded";
      toast.success(`${kind.toUpperCase()} exported — ${location}`);
    } catch (err) {
      console.error(err);
      toast.error(`Failed to export ${kind.toUpperCase()}`);
    }
  }

  return (
    <AppShell title={t("reports.title")}>
      <Link to="/settings" className="inline-flex items-center gap-1 text-sm text-muted-foreground mb-3">
        <ArrowLeft size={16} /> {t("common.back")}
      </Link>

      <div className="card-surface p-4 space-y-3">
        <div className="grid grid-cols-2 gap-2">
          <label className="block">
            <span className="text-xs text-muted-foreground">{t("reports.from")}</span>
            <input
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="w-full mt-1 rounded-xl border border-input bg-background px-3 py-2 text-sm"
            />
          </label>
          <label className="block">
            <span className="text-xs text-muted-foreground">{t("reports.to")}</span>
            <input
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="w-full mt-1 rounded-xl border border-input bg-background px-3 py-2 text-sm"
            />
          </label>
        </div>
        <button
          onClick={generate}
          className="w-full rounded-full bg-primary text-primary-foreground py-3 font-medium"
        >
          {t("reports.generate")}
        </button>
      </div>

      {generated && (
        <>
          <div className="mt-4 rounded-2xl overflow-hidden border border-border bg-card shadow-sm">
            <div className="bg-primary text-primary-foreground px-4 py-3">
              <div className="text-base font-bold">Mechanic Exit &amp; Attendance Report</div>
              <div className="text-xs opacity-90">BOTTOMS GALLERY PVT. LTD.</div>
            </div>
            <div className="p-4 space-y-2">
              <div className="text-sm font-semibold border-b border-border pb-1">Report Details</div>
              <div className="grid grid-cols-3 gap-2 text-xs">
                <Detail label="Floor" value={String(profile?.floor_number ?? "—")} />
                <Detail label="Supervisor" value={profile?.supervisor_name ?? "—"} />
                <Detail label="Card" value={profile?.supervisor_card ?? "—"} />
              </div>
              <div className="text-xs text-muted-foreground pt-1">
                Period: <b className="text-foreground">{from || "—"}</b> to{" "}
                <b className="text-foreground">{to || "—"}</b>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-2">
                <MiniStat label={t("reports.totalSessions")} value={generated.summary.sessions} />
                <MiniStat label={t("reports.totalPresent")} value={generated.summary.present} />
                <MiniStat label={t("reports.totalStayed")} value={generated.summary.stayed} />
              </div>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <DownBtn onClick={() => handleExport("pdf")} icon={<FileDown size={16} />} label={t("reports.downloadPdf")} />
            <DownBtn
              onClick={() => handleExport("xlsx")}
              icon={<FileSpreadsheet size={16} />}
              label={t("reports.downloadXlsx")}
            />
            <DownBtn onClick={() => handleExport("csv")} icon={<FileText size={16} />} label={t("reports.downloadCsv")} />
            <DownBtn onClick={() => handleExport("json")} icon={<FileJson size={16} />} label="JSON" />
          </div>

          {generated.rows.length === 0 ? (
            <div className="mt-4 card-surface p-6 text-center text-muted-foreground">{t("reports.noData")}</div>
          ) : (
            <DateGrouped rows={generated.rows} />
          )}
        </>
      )}
    </AppShell>
  );
}

function DateGrouped({ rows }: { rows: ReportRow[] }) {
  const map = new Map<string, ReportRow[]>();
  for (const r of rows) {
    const arr = map.get(r.date) ?? [];
    arr.push(r);
    map.set(r.date, arr);
  }
  const dates = Array.from(map.keys()).sort();
  return (
    <div className="mt-4 space-y-3">
      {dates.map((d) => {
        const dayRows = map.get(d) ?? [];
        const first = dayRows[0];
        if (!first) return null;
        const label = new Date(d + "T00:00:00").toLocaleDateString(undefined, {
          weekday: "short",
          year: "numeric",
          month: "short",
          day: "numeric",
        });
        return (
          <div key={d} className="card-surface overflow-hidden">
            <div className="px-3 py-2 bg-muted/50 border-b border-border flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <div className="text-sm font-semibold">Duty Date: {label}</div>
              <div className="text-[11px] text-muted-foreground">
                Reg. Leave <b className="text-foreground">{first.regular}</b> · Final{" "}
                <b className="text-foreground">{first.final}</b>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full text-xs">
                <thead className="bg-primary/5 text-muted-foreground">
                  <tr className="text-left">
                    <th className="p-2">Mechanic</th>
                    <th className="p-2">Card No</th>
                    <th className="p-2">Presence</th>
                    <th className="p-2">Stayed</th>
                    <th className="p-2">Exit Time</th>
                  </tr>
                </thead>
                <tbody>
                  {dayRows.map((r, i) => (
                    <tr key={i} className="border-t border-border">
                      <td className="p-2 font-medium">{r.mechanic}</td>
                      <td className="p-2">{r.card}</td>
                      <td className={"p-2 " + (r.present === "Yes" ? "text-emerald-600" : "text-destructive")}>
                        {r.present}
                      </td>
                      <td className="p-2">{r.stayed}</td>
                      <td className="p-2">{r.exitTime || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-muted/40 border border-border px-2 py-1.5">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="text-sm font-semibold truncate">{value}</div>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg bg-surface border border-border px-3 py-2">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="text-lg font-semibold">{value}</div>
    </div>
  );
}

function DownBtn({ onClick, icon, label }: { onClick: () => void; icon: React.ReactNode; label: string }) {
  return (
    <button
      onClick={onClick}
      className="rounded-xl border border-input bg-card py-3 px-3 text-sm font-medium inline-flex items-center justify-center gap-2"
    >
      {icon}
      {label}
    </button>
  );
}