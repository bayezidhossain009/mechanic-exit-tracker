import { createFileRoute, Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { ArrowLeft, Facebook, Instagram, Github, MessageCircle, Code2 } from "lucide-react";

import { AppShell } from "@/components/AppShell";

export const Route = createFileRoute("/settings/developer")({
  component: DeveloperPage,
});

const LINKS = [
  { label: "Facebook", href: "https://www.facebook.com/bayezid.hossain.007", Icon: Facebook, color: "#1877F2" },
  { label: "Instagram", href: "https://www.instagram.com/bayezid.hossain.007", Icon: Instagram, color: "#E4405F" },
  { label: "GitHub", href: "https://github.com/bayezid-404", Icon: Github, color: "#24292e" },
  { label: "WhatsApp", href: "https://wa.me/8801613164879", Icon: MessageCircle, color: "#25D366" },
];

function DeveloperPage() {
  const { t } = useTranslation();
  return (
    <AppShell title={t("settings.developer")}>
      <Link to="/settings" className="inline-flex items-center gap-1 text-sm text-muted-foreground mb-3">
        <ArrowLeft size={16} /> {t("common.back")}
      </Link>
      <div className="card-surface p-6 text-center relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-[0.06] pointer-events-none"
          style={{
            background:
              "radial-gradient(circle at 30% 20%, var(--primary), transparent 60%), radial-gradient(circle at 70% 90%, var(--primary), transparent 55%)",
          }}
        />
        <div className="relative mx-auto h-24 w-24 rounded-full bg-primary text-primary-foreground grid place-items-center shadow-lg">
          <Code2 size={44} strokeWidth={1.75} />
        </div>
        <div className="relative mt-4 text-xl font-semibold">Bayezid Miah</div>
        <div className="relative inline-flex items-center gap-1.5 mt-1 rounded-full bg-primary/10 text-primary px-3 py-1 text-xs font-medium">
          <Code2 size={12} /> Programmer &amp; Developer
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        {LINKS.map(({ label, href, Icon, color }) => (
          <a
            key={label}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="card-surface p-4 flex flex-col items-center gap-2 hover:shadow-[var(--shadow-elevated)] transition-shadow"
          >
            <div className="h-11 w-11 rounded-full grid place-items-center text-white" style={{ backgroundColor: color }}>
              <Icon size={20} />
            </div>
            <div className="text-sm font-medium">{label}</div>
          </a>
        ))}
      </div>
    </AppShell>
  );
}
