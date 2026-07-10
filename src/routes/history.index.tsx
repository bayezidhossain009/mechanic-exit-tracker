import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronRight, CalendarSearch } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { useRepoQuery } from "@/hooks/use-repo-query";
import type { Attendance, DailySession } from "@/models";
import { attendanceRepository, sessionRepository } from "@/repositories";
import { formatDateLong, to12h } from "@/lib/time";

export const Route = createFileRoute("/history/")({
  component: HistoryPage,
});

function HistoryPage() {
  const { t, i18n } = useTranslation();
  const [month, setMonth] = useState<string>("");
  const [year, setYear] = useState<string>("");

  const sessions = useRepoQuery<DailySession[]>(() => sessionRepository.list(), []);
  const attendance = useRepoQuery<Attendance[]>(() => attendanceRepository.listAll(), []);

  const filtered = useMemo(() => {
    if (!sessions) return [];
    return sessions.filter((s) => {
      if (year && !s.date.startsWith(year)) return false;
      if (month && !s.date.startsWith(month)) return false;
      return true;
    });
  }, [sessions, month, year]);

  const attBySession = useMemo(() => {
    const m = new Map<string, { present: number; stayed: number }>();
    for (const a of attendance ?? []) {
      const cur = m.get(a.session_id) ?? { present: 0, stayed: 0 };
      if (a.is_present) cur.present += 1;
      if (a.is_present && a.stayed_after_regular_leave) cur.stayed += 1;
      m.set(a.session_id, cur);
    }
    return m;
  }, [attendance]);

  return (
    <AppShell title={t("history.title")}>
      <div className="grid grid-cols-2 gap-2 mb-3">
        <label className="block">
          <span className="text-xs text-muted-foreground">{t("history.filterMonth")}</span>
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="w-full rounded-xl border border-input bg-card px-3 py-2 text-sm mt-1"
          />
        </label>
        <label className="block">
          <span className="text-xs text-muted-foreground">{t("history.filterYear")}</span>
          <input
            type="number"
            min={2020}
            max={2100}
            value={year}
            placeholder={t("history.all")}
            onChange={(e) => setYear(e.target.value)}
            className="w-full rounded-xl border border-input bg-card px-3 py-2 text-sm mt-1"
          />
        </label>
      </div>

      {filtered.length === 0 && (
        <div className="card-surface p-8 text-center text-muted-foreground flex flex-col items-center gap-2">
          <CalendarSearch />
          {t("history.empty")}
        </div>
      )}

      <ul className="space-y-2">
        {filtered.map((s) => {
          const stats = attBySession.get(s.id) ?? { present: 0, stayed: 0 };
          return (
            <li key={s.id}>
              <Link to="/history/$id" params={{ id: s.id }} className="card-surface p-4 flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <div className="font-medium truncate">{formatDateLong(s.date, i18n.language)}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    {to12h(s.regular_leave_time)} · {to12h(s.final_leave_time)} · {stats.present} present ·{" "}
                    {stats.stayed} stayed
                  </div>
                </div>
                <ChevronRight size={18} className="text-muted-foreground" />
              </Link>
            </li>
          );
        })}
      </ul>
    </AppShell>
  );
}