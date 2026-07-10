import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { ArrowLeft, ArrowRight, Check, Clock } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { MechanicAvatar } from "@/components/MechanicAvatar";
import { useHydrated } from "@/hooks/use-hydrated";
import { useRepoQuery } from "@/hooks/use-repo-query";
import type { Attendance, Mechanic } from "@/models";
import {
  attendanceRepository,
  mechanicRepository,
  sessionRepository,
} from "@/repositories";
import { to12h, todayISO } from "@/lib/time";
import { uid } from "@/utils/uid";

export const Route = createFileRoute("/session")({
  component: SessionPage,
});

type Step = 1 | 2 | 3;

function SessionPage() {
  const hydrated = useHydrated();
  const { t } = useTranslation();
  const nav = useNavigate();
  const today = todayISO();
  const [step, setStep] = useState<Step>(1);

  const [regular, setRegular] = useState("17:00");
  const [finalT, setFinalT] = useState("20:00");
  const [remark, setRemark] = useState("");

  const session = useRepoQuery(() => sessionRepository.getByDate(today), [today]);
  const mechanics = useRepoQuery(() => mechanicRepository.list(), []);
  const attendance = useRepoQuery(
    () => (session ? attendanceRepository.listBySession(session.id) : Promise.resolve([])),
    [session?.id],
  );

  useEffect(() => {
    if (session) {
      setRegular(session.regular_leave_time);
      setFinalT(session.final_leave_time);
      setRemark(session.remark ?? "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.id]);

  if (!hydrated) {
    return (
      <AppShell title={t("nav.session")}>
        <div className="text-muted-foreground">{t("common.loading")}</div>
      </AppShell>
    );
  }

  if (!mechanics || mechanics.length === 0) {
    return (
      <AppShell title={t("nav.session")}>
        <div className="card-surface p-6 text-center text-muted-foreground">
          Add mechanics first before starting a session.
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell title={t("nav.session")}>
      <Stepper step={step} />
      {step === 1 && (
        <Step1
          regular={regular}
          setRegular={setRegular}
          finalT={finalT}
          setFinalT={setFinalT}
          remark={remark}
          setRemark={setRemark}
          onNext={async () => {
            await sessionRepository.upsert({
              date: today,
              regular_leave_time: regular,
              final_leave_time: finalT,
              remark: remark.trim() || undefined,
            });
            setStep(2);
          }}
        />
      )}
      {step === 2 && session && mechanics && (
        <Step2
          mechanics={mechanics}
          sessionId={session.id}
          attendance={attendance ?? []}
          onBack={() => setStep(1)}
          onNext={() => setStep(3)}
        />
      )}
      {step === 3 && session && mechanics && (
        <Step3
          mechanics={mechanics}
          attendance={attendance ?? []}
          onBack={() => setStep(2)}
          onFinish={() => {
            toast.success("Session saved");
            nav({ to: "/" });
          }}
        />
      )}
    </AppShell>
  );
}

function Stepper({ step }: { step: Step }) {
  const { t } = useTranslation();
  const items = [t("session.step1"), t("session.step2"), t("session.step3")];
  return (
    <div className="flex items-center gap-2 mb-4">
      {items.map((label, i) => {
        const n = (i + 1) as Step;
        const active = step === n;
        const done = step > n;
        return (
          <div key={label} className="flex-1 flex items-center gap-2">
            <div
              className={`h-8 w-8 shrink-0 grid place-items-center rounded-full text-sm font-semibold ${
                active
                  ? "bg-primary text-primary-foreground"
                  : done
                    ? "bg-success text-success-foreground"
                    : "bg-surface-2 text-muted-foreground"
              }`}
            >
              {done ? <Check size={16} /> : n}
            </div>
            <div className={`text-xs truncate ${active ? "text-foreground" : "text-muted-foreground"}`}>{label}</div>
          </div>
        );
      })}
    </div>
  );
}

function Step1(props: {
  regular: string;
  setRegular: (v: string) => void;
  finalT: string;
  setFinalT: (v: string) => void;
  remark: string;
  setRemark: (v: string) => void;
  onNext: () => Promise<void>;
}) {
  const { t } = useTranslation();
  const [saving, setSaving] = useState(false);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
          await props.onNext();
        } finally {
          setSaving(false);
        }
      }}
      className="card-surface p-5 space-y-4"
    >
      <TimeField label={t("session.regularLeave")} value={props.regular} onChange={props.setRegular} />
      <TimeField label={t("session.finalLeave")} value={props.finalT} onChange={props.setFinalT} />
      <label className="block">
        <span className="block text-sm text-foreground/80 mb-1.5">{t("session.remark")}</span>
        <textarea
          value={props.remark}
          onChange={(e) => props.setRemark(e.target.value)}
          rows={3}
          className="w-full rounded-xl border border-input bg-background px-4 py-2.5 outline-none focus:border-primary"
        />
      </label>
      <button
        disabled={saving}
        className="w-full rounded-full bg-primary text-primary-foreground py-3 font-medium disabled:opacity-60"
      >
        {saving ? "..." : t("session.next")}
      </button>
    </form>
  );
}

function Step2({
  mechanics,
  sessionId,
  attendance,
  onBack,
  onNext,
}: {
  mechanics: Mechanic[];
  sessionId: string;
  attendance: Attendance[];
  onBack: () => void;
  onNext: () => void;
}) {
  const { t } = useTranslation();
  const attMap = useMemo(() => new Map(attendance.map((a) => [a.mechanic_id, a])), [attendance]);
  const [presentIds, setPresentIds] = useState<Set<string>>(() => {
    const s = new Set<string>();
    for (const a of attendance) if (a.is_present) s.add(a.mechanic_id);
    if (attendance.length === 0) mechanics.forEach((m) => s.add(m.id));
    return s;
  });
  const [saving, setSaving] = useState(false);

  function toggle(id: string) {
    const next = new Set(presentIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setPresentIds(next);
  }

  async function save() {
    setSaving(true);
    try {
      const now = new Date().toISOString();
      const rows: Attendance[] = mechanics.map((m) => {
        const existing = attMap.get(m.id);
        const present = presentIds.has(m.id);
        return {
          id: existing?.id ?? uid(),
          session_id: sessionId,
          mechanic_id: m.id,
          is_present: present,
          stayed_after_regular_leave: present ? existing?.stayed_after_regular_leave ?? false : false,
          working_until: present ? existing?.working_until : undefined,
          exit_time: present ? existing?.exit_time : undefined,
          created_at: existing?.created_at ?? now,
          updated_at: now,
        };
      });
      await attendanceRepository.upsertMany(rows);
      onNext();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="text-sm text-muted-foreground">{t("session.presentCount", { n: presentIds.size })}</div>
      <ul className="space-y-2">
        {mechanics.map((m) => {
          const checked = presentIds.has(m.id);
          return (
            <li key={m.id}>
              <button
                type="button"
                onClick={() => toggle(m.id)}
                className={`w-full flex items-center gap-3 card-surface p-3 text-left ${
                  checked ? "ring-2 ring-primary" : ""
                }`}
              >
                <MechanicAvatar src={m.photo_uri} name={m.name} />
                <div className="flex-1 min-w-0">
                  <div className="font-medium truncate">{m.name}</div>
                  <div className="text-xs text-muted-foreground truncate">#{m.card_number}</div>
                </div>
                <div
                  className={`h-6 w-6 rounded-md border-2 grid place-items-center ${
                    checked ? "border-primary bg-primary text-primary-foreground" : "border-input"
                  }`}
                >
                  {checked && <Check size={16} />}
                </div>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="flex gap-2 pt-2">
        <button
          onClick={onBack}
          className="flex-1 rounded-full border border-input py-3 font-medium inline-flex items-center justify-center gap-2"
        >
          <ArrowLeft size={16} /> {t("session.back")}
        </button>
        <button
          onClick={save}
          disabled={saving}
          className="flex-1 rounded-full bg-primary text-primary-foreground py-3 font-medium disabled:opacity-60 inline-flex items-center justify-center gap-2"
        >
          {t("session.next")} <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
}

function Step3({
  mechanics,
  attendance,
  onBack,
  onFinish,
}: {
  mechanics: Mechanic[];
  attendance: Attendance[];
  onBack: () => void;
  onFinish: () => void;
}) {
  const { t } = useTranslation();
  const [rows, setRows] = useState<Attendance[]>(attendance);
  const [saving, setSaving] = useState(false);
  const present = rows.filter((r) => r.is_present);
  const mechMap = useMemo(() => new Map(mechanics.map((m) => [m.id, m])), [mechanics]);

  function update(id: string, patch: Partial<Attendance>) {
    setRows((prev) => prev.map((r) => (r.mechanic_id === id ? { ...r, ...patch } : r)));
  }

  async function save() {
    setSaving(true);
    try {
      const now = new Date().toISOString();
      const withStamp = rows.map((r) => ({ ...r, updated_at: now }));
      await attendanceRepository.upsertMany(withStamp);
      onFinish();
    } finally {
      setSaving(false);
    }
  }

  if (present.length === 0) {
    return (
      <div className="space-y-3">
        <div className="card-surface p-6 text-center text-muted-foreground">No present mechanics.</div>
        <button onClick={onBack} className="w-full rounded-full border border-input py-3">
          {t("session.back")}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <ul className="space-y-3">
        {present.map((r) => {
          const m = mechMap.get(r.mechanic_id);
          if (!m) return null;
          return (
            <li key={r.id} className="card-surface p-3">
              <div className="flex items-center gap-3">
                <MechanicAvatar src={m.photo_uri} name={m.name} />
                <div className="flex-1 min-w-0">
                  <div className="font-medium truncate">{m.name}</div>
                  <div className="text-xs text-muted-foreground truncate">#{m.card_number}</div>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <label
                  className={`flex items-center gap-2 rounded-xl border-2 p-2.5 cursor-pointer text-sm ${
                    !r.stayed_after_regular_leave ? "border-primary bg-primary-container/40" : "border-input"
                  }`}
                >
                  <input
                    type="radio"
                    className="sr-only"
                    checked={!r.stayed_after_regular_leave}
                    onChange={() =>
                      update(r.mechanic_id, { stayed_after_regular_leave: false, working_until: undefined })
                    }
                  />
                  {t("session.wentHome")}
                </label>
                <label
                  className={`flex items-center gap-2 rounded-xl border-2 p-2.5 cursor-pointer text-sm ${
                    r.stayed_after_regular_leave ? "border-primary bg-primary-container/40" : "border-input"
                  }`}
                >
                  <input
                    type="radio"
                    className="sr-only"
                    checked={r.stayed_after_regular_leave}
                    onChange={() => update(r.mechanic_id, { stayed_after_regular_leave: true })}
                  />
                  {t("session.stayed")}
                </label>
              </div>
              <div className="mt-3">
                <MiniTime
                  label={t("session.exitTime") + " *"}
                  value={r.exit_time ?? ""}
                  onChange={(v) => update(r.mechanic_id, { exit_time: v || undefined })}
                />
              </div>
            </li>
          );
        })}
      </ul>
      <div className="flex gap-2 pt-2">
        <button onClick={onBack} className="flex-1 rounded-full border border-input py-3 font-medium">
          {t("session.back")}
        </button>
        <button
          onClick={save}
          disabled={saving}
          className="flex-1 rounded-full bg-primary text-primary-foreground py-3 font-medium disabled:opacity-60"
        >
          {t("session.finish")}
        </button>
      </div>
    </div>
  );
}

function TimeField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="block">
      <span className="block text-sm text-foreground/80 mb-1.5">{label}</span>
      <div className="relative">
        <input
          type="time"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full rounded-xl border border-input bg-background px-4 py-2.5 outline-none focus:border-primary"
        />
        <div className="mt-1 text-xs text-muted-foreground">{to12h(value)}</div>
      </div>
    </label>
  );
}

function MiniTime({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="block">
      <span className="flex items-center gap-1 text-xs text-muted-foreground mb-1">
        <Clock size={12} /> {label}
      </span>
      <div className="flex items-center gap-2">
        <input
          type="time"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="flex-1 rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-primary"
        />
        <span className="text-sm font-medium min-w-[80px] text-right">{value ? to12h(value) : "—"}</span>
      </div>
    </label>
  );
}