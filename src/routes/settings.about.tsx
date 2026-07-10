import { createFileRoute, Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { ArrowLeft } from "lucide-react";

import { AppShell } from "@/components/AppShell";

export const Route = createFileRoute("/settings/about")({
  component: AboutPage,
});

function AboutPage() {
  const { t } = useTranslation();
  return (
    <AppShell title={t("settings.about")}>
      <Link to="/settings" className="inline-flex items-center gap-1 text-sm text-muted-foreground mb-3">
        <ArrowLeft size={16} /> {t("common.back")}
      </Link>
      <div className="card-surface p-6 space-y-4">
        <div className="text-center">
          <div className="text-xs uppercase tracking-widest text-muted-foreground">Application</div>
          <div className="text-xl font-semibold mt-1">Mechanic Exit Tracker</div>
        </div>
        <Line label="Developed by" value="Bayezid Miah" />
        <Line label="Factory" value="BOTTOMS GALLERY PVT. LTD." />
        <Line label="Version" value="1.0.0" />
      </div>
      <p className="mt-6 text-center text-xs text-muted-foreground">
        Offline-first attendance tracker for factory floor mechanics.
      </p>
    </AppShell>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between border-t border-border pt-3 first:border-0 first:pt-0">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-sm font-medium">{value}</span>
    </div>
  );
}
