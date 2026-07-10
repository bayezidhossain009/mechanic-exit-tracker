import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { CalendarDays, Users, UserCheck, UserX, MoonStar, Sunrise, PlayCircle, ArrowRight } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { useProfile } from "@/hooks/use-profile";
import { useHydrated } from "@/hooks/use-hydrated";
import { useRepoQuery } from "@/hooks/use-repo-query";
import {
  attendanceRepository,
  mechanicRepository,
  profileRepository,
  sessionRepository,
} from "@/repositories";
import { formatDateLong, to12h, todayISO } from "@/lib/time";
import { toast } from "sonner";

export const Route = createFileRoute("/")({
  component: HomePage,
});

let splashShown = false;

function HomePage() {
  const hydrated = useHydrated();
  const [splashDone, setSplashDone] = useState(splashShown);
  useEffect(() => {
    if (!hydrated || splashShown) { setSplashDone(true); return; }
    const t = setTimeout(() => { splashShown = true; setSplashDone(true); }, 2200);
    return () => clearTimeout(t);
  }, [hydrated]);
  if (!hydrated || !splashDone) return <SplashScreen />;
  return <HydratedHome />;
}


function SplashScreen() {
  return (
    <div className="min-h-screen relative overflow-hidden bg-primary text-primary-foreground grid place-items-center px-6">
      <div
        className="absolute inset-0 opacity-30 pointer-events-none"
        style={{
          background:
            "radial-gradient(circle at 20% 20%, oklch(1 0 0 / 0.15), transparent 40%), radial-gradient(circle at 80% 80%, oklch(1 0 0 / 0.12), transparent 45%)",
        }}
      />
      <div className="relative text-center animate-fade-in">
        <div className="mx-auto h-20 w-20 rounded-3xl bg-primary-foreground/15 backdrop-blur grid place-items-center border border-primary-foreground/25 animate-scale-in">
          <span className="text-3xl font-black tracking-tight">BG</span>
        </div>
        <div className="mt-5 text-[11px] uppercase tracking-[0.35em] opacity-80">Mechanic Exit Tracker</div>
        <div className="mt-2 text-2xl font-bold leading-tight">BOTTOMS GALLERY</div>
        <div className="text-sm font-medium opacity-90 tracking-wide">PVT. LTD.</div>
        <div className="mt-6 h-px w-24 mx-auto bg-primary-foreground/30" />
        <div className="mt-4 text-base font-semibold">Mechanic Exit Tracker</div>
        <div className="mt-6 flex justify-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-primary-foreground/80 animate-pulse" />
          <span className="h-1.5 w-1.5 rounded-full bg-primary-foreground/60 animate-pulse [animation-delay:150ms]" />
          <span className="h-1.5 w-1.5 rounded-full bg-primary-foreground/40 animate-pulse [animation-delay:300ms]" />
        </div>
      </div>
      <div className="absolute bottom-6 inset-x-0 text-center text-[11px] opacity-70">
        Developed by Bayezid Miah
      </div>
    </div>
  );
}

function HydratedHome() {
  const { profile, loading } = useProfile();
  if (loading) return <SplashScreen />;
  if (!profile) return <SetupScreen />;
  return <Dashboard />;
}

function SetupScreen() {
  const { t } = useTranslation();
  const nav = useNavigate();
  const [floor, setFloor] = useState("");
  const [name, setName] = useState("");
  const [card, setCard] = useState("");
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!floor.trim() || !name.trim() || !card.trim()) {
      toast.error(t("setup.required"));
      return;
    }
    setSaving(true);
    try {
      await profileRepository.upsert({
        floor_number: floor.trim(),
        supervisor_name: name.trim(),
        supervisor_card: card.trim(),
        phone: phone.trim() || undefined,
      });
      toast.success("Profile saved");
      nav({ to: "/" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <div className="bg-primary text-primary-foreground px-6 pt-12 pb-10 rounded-b-3xl">
        <div className="text-[11px] uppercase tracking-widest opacity-80">Mechanic Exit Tracker</div>
        <div className="text-2xl font-semibold mt-1">Floor Setup</div>
        <div className="text-sm opacity-80">BOTTOMS GALLERY PVT. LTD.</div>
      </div>
      <form onSubmit={submit} className="mx-auto w-full max-w-md px-4 -mt-6">
        <div className="card-surface p-5 space-y-4">
          <div>
            <div className="text-lg font-semibold">{t("setup.title")}</div>
            <div className="text-sm text-muted-foreground">{t("setup.subtitle")}</div>
          </div>
          <Field label={t("setup.floor") + " *"} value={floor} onChange={setFloor} placeholder="e.g. 3" />
          <Field label={t("setup.supervisor") + " *"} value={name} onChange={setName} />
          <Field label={t("setup.card") + " *"} value={card} onChange={setCard} />
          <Field label={t("setup.phone")} value={phone} onChange={setPhone} type="tel" />
          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-full bg-primary text-primary-foreground py-3 font-medium disabled:opacity-60"
          >
            {saving ? "Saving..." : t("setup.save")}
          </button>
        </div>
        <p className="text-center text-xs text-muted-foreground mt-4">
          Developed by Bayezid Miah
        </p>
      </form>
    </div>
  );
}

function Field({
  label, value, onChange, type = "text", placeholder,
}: { label: string; value: string; onChange: (v: string) => void; type?: string; placeholder?: string }) {
  return (
    <label className="block">
      <span className="block text-sm text-foreground/80 mb-1.5">{label}</span>
      <input
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-input bg-background px-4 py-2.5 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
      />
    </label>
  );
}

function Dashboard() {
  const { t, i18n } = useTranslation();
  const today = todayISO();
  const session = useRepoQuery(() => sessionRepository.getByDate(today), [today]);
  const mechanics = useRepoQuery(() => mechanicRepository.list(), []);
  const attendance = useRepoQuery(
    () => (session ? attendanceRepository.listBySession(session.id) : Promise.resolve([])),
    [session?.id],
  );

  const total = mechanics?.length ?? 0;
  const present = attendance?.filter((a) => a.is_present).length ?? 0;
  const absent = attendance ? Math.max(0, total - present) : 0;
  const stayed = attendance?.filter((a) => a.is_present && a.stayed_after_regular_leave).length ?? 0;
  const went = attendance?.filter((a) => a.is_present && !a.stayed_after_regular_leave).length ?? 0;

  return (
    <AppShell>
      <div className="space-y-4">
        <div className="card-surface p-5">
          <div className="flex items-center gap-3 text-muted-foreground text-sm">
            <CalendarDays size={16} />
            <span>{t("dashboard.today")}</span>
          </div>
          <div className="mt-1 text-xl font-semibold">{formatDateLong(today, i18n.language)}</div>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <TimeChip icon={<Sunrise size={16} />} label={t("dashboard.regularLeave")} value={to12h(session?.regular_leave_time ?? "17:00")} />
            <TimeChip icon={<MoonStar size={16} />} label={t("dashboard.finalLeave")} value={to12h(session?.final_leave_time ?? "20:00")} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Stat icon={<Users className="text-primary" />} label={t("dashboard.total")} value={total} />
          <Stat icon={<UserCheck className="text-[color:var(--success)]" />} label={t("dashboard.present")} value={present} />
          <Stat icon={<UserX className="text-[color:var(--destructive)]" />} label={t("dashboard.absent")} value={absent} />
          <Stat icon={<MoonStar className="text-primary" />} label={t("dashboard.stayed")} value={stayed} />
        </div>

        <div className="card-surface p-4 flex items-center justify-between">
          <div>
            <div className="text-sm text-muted-foreground">{t("dashboard.wentHome")}</div>
            <div className="text-2xl font-semibold">{went}</div>
          </div>
          <div className="text-right">
            <div className="text-sm text-muted-foreground">{t("dashboard.stayed")}</div>
            <div className="text-2xl font-semibold">{stayed}</div>
          </div>
        </div>

        <Link
          to="/session"
          className="flex items-center justify-between rounded-2xl bg-primary text-primary-foreground px-5 py-4 shadow-[var(--shadow-elevated)]"
        >
          <div className="flex items-center gap-3">
            <PlayCircle />
            <span className="font-semibold">
              {session ? t("dashboard.continue") : t("dashboard.start")}
            </span>
          </div>
          <ArrowRight />
        </Link>
      </div>
    </AppShell>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: number }) {
  return (
    <div className="stat-tile">
      <div className="flex items-center justify-between">
        <div className="text-sm text-muted-foreground">{label}</div>
        <div>{icon}</div>
      </div>
      <div className="mt-2 text-3xl font-semibold">{value}</div>
    </div>
  );
}

function TimeChip({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-xl bg-surface border border-border px-3 py-2">
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        {icon}
        <span>{label}</span>
      </div>
      <div className="mt-1 font-semibold">{value}</div>
    </div>
  );
}
