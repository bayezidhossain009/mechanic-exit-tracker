import { createFileRoute, Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { ChevronRight, Globe, Palette, User2, FileBarChart2, Download, Upload, Info, Code2 } from "lucide-react";
import { useRef } from "react";
import { toast } from "sonner";

import { AppShell } from "@/components/AppShell";
import { useProfile } from "@/hooks/use-profile";
import { useHydrated } from "@/hooks/use-hydrated";
import { profileRepository } from "@/repositories";
import { BackupService } from "@/services/BackupService";

export const Route = createFileRoute("/settings/")({
  component: SettingsPage,
});

function SettingsPage() {
  const hydrated = useHydrated();
  const { t } = useTranslation();
  const { profile } = useProfile();
  const fileRef = useRef<HTMLInputElement>(null);

  async function setLang(lang: "en" | "bn") {
    await profileRepository.upsert({ language: lang });
  }
  async function setTheme(theme: "light" | "dark" | "system") {
    await profileRepository.upsert({ theme });
  }

  async function exportBackup() {
    try {
      const written = await BackupService.export();
      const suffix = written.relativePath ? `Saved to ${written.relativePath}` : "Downloaded";
      toast.success(`Backup exported — ${suffix}`);
    } catch (err) {
      console.error(err);
      toast.error("Failed to export backup");
    }
  }

  async function importBackup(file: File) {
    try {
      const text = await file.text();
      if (!confirm(t("backup.confirm"))) return;
      await BackupService.restoreFromText(text);
      toast.success(t("backup.success"));
    } catch (e) {
      console.error(e);
      toast.error(t("backup.invalid"));
    }
  }

  if (!hydrated)
    return (
      <AppShell title={t("settings.title")}>
        <div />
      </AppShell>
    );

  return (
    <AppShell title={t("settings.title")}>
      <div className="space-y-4">
        <Section title={t("settings.profile")}>
          <div className="p-4">
            <div className="text-xs text-muted-foreground">Floor {profile?.floor_number}</div>
            <div className="font-medium">{profile?.supervisor_name}</div>
            <div className="text-xs text-muted-foreground">
              #{profile?.supervisor_card}
              {profile?.phone ? " · " + profile.phone : ""}
            </div>
            <Link to="/settings/profile" className="mt-3 inline-flex items-center gap-1 text-sm text-primary">
              <User2 size={14} /> Edit profile
            </Link>
          </div>
        </Section>

        <Section title={t("settings.language")}>
          <SegChoice
            value={profile?.language ?? "en"}
            options={[
              { value: "en", label: t("settings.english") },
              { value: "bn", label: t("settings.bangla") },
            ]}
            onChange={(v) => setLang(v as "en" | "bn")}
            icon={<Globe size={16} />}
          />
        </Section>

        <Section title={t("settings.theme")}>
          <SegChoice
            value={profile?.theme ?? "system"}
            options={[
              { value: "light", label: t("settings.light") },
              { value: "dark", label: t("settings.dark") },
              { value: "system", label: t("settings.system") },
            ]}
            onChange={(v) => setTheme(v as "light" | "dark" | "system")}
            icon={<Palette size={16} />}
          />
        </Section>

        <Section title="">
          <LinkRow to="/settings/reports" icon={<FileBarChart2 size={18} />} label={t("settings.reports")} />
          <button
            onClick={exportBackup}
            className="w-full flex items-center gap-3 px-4 py-3.5 border-t border-border text-left"
          >
            <Download size={18} className="text-primary" />
            <span className="flex-1 text-sm font-medium">{t("settings.backup")}</span>
          </button>
          <button
            onClick={() => fileRef.current?.click()}
            className="w-full flex items-center gap-3 px-4 py-3.5 border-t border-border text-left"
          >
            <Upload size={18} className="text-primary" />
            <span className="flex-1 text-sm font-medium">{t("settings.restore")}</span>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(e) => e.target.files?.[0] && importBackup(e.target.files[0])}
          />
        </Section>

        <Section title="">
          <LinkRow to="/settings/developer" icon={<Code2 size={18} />} label={t("settings.developer")} />
          <LinkRow to="/settings/about" icon={<Info size={18} />} label={t("settings.about")} border />
        </Section>
      </div>
    </AppShell>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      {title && <div className="px-1 pb-1.5 text-xs uppercase tracking-wider text-muted-foreground">{title}</div>}
      <div className="card-surface overflow-hidden">{children}</div>
    </div>
  );
}

function SegChoice({
  value,
  options,
  onChange,
  icon,
}: {
  value: string;
  options: { value: string; label: string }[];
  onChange: (v: string) => void;
  icon?: React.ReactNode;
}) {
  return (
    <div className="p-3">
      <div className="flex gap-1 bg-surface-2 rounded-full p-1">
        {options.map((o) => {
          const active = value === o.value;
          return (
            <button
              key={o.value}
              onClick={() => onChange(o.value)}
              className={`flex-1 rounded-full py-2 text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-colors ${
                active ? "bg-primary text-primary-foreground" : "text-muted-foreground"
              }`}
            >
              {icon}
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function LinkRow({ to, icon, label, border }: { to: string; icon: React.ReactNode; label: string; border?: boolean }) {
  return (
    <Link to={to} className={`flex items-center gap-3 px-4 py-3.5 ${border ? "border-t border-border" : ""}`}>
      <span className="text-primary">{icon}</span>
      <span className="flex-1 text-sm font-medium">{label}</span>
      <ChevronRight size={16} className="text-muted-foreground" />
    </Link>
  );
}