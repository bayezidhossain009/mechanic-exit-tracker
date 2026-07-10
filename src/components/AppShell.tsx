import { Link, useRouterState } from "@tanstack/react-router";
import { Home, Users, ClipboardList, History, Settings } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

export function AppShell({ children, title }: { children: ReactNode; title?: string }) {
  const { t } = useTranslation();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const nav = [
    { to: "/", label: t("nav.home"), icon: Home, match: (p: string) => p === "/" },
    { to: "/mechanics", label: t("nav.mechanics"), icon: Users, match: (p: string) => p.startsWith("/mechanics") },
    { to: "/session", label: t("nav.session"), icon: ClipboardList, match: (p: string) => p.startsWith("/session") },
    { to: "/history", label: t("nav.history"), icon: History, match: (p: string) => p.startsWith("/history") },
    { to: "/settings", label: t("nav.settings"), icon: Settings, match: (p: string) => p.startsWith("/settings") },
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="sticky top-0 z-30 bg-primary text-primary-foreground">
        <div className="mx-auto max-w-2xl px-4 py-4">
          <div className="text-[11px] uppercase tracking-widest opacity-75">{t("app.company")}</div>
          <div className="text-lg font-semibold leading-tight">{title ?? t("app.name")}</div>
          <div className="text-[11px] opacity-75">{t("app.factory")}</div>
        </div>
      </header>
      <main className="flex-1 mx-auto w-full max-w-2xl px-4 py-4 pb-28">{children}</main>
      <nav className="fixed bottom-0 inset-x-0 z-40 bg-card border-t border-border">
        <div className="mx-auto max-w-2xl grid grid-cols-5">
          {nav.map((n) => {
            const active = n.match(pathname);
            const Icon = n.icon;
            return (
              <Link
                key={n.to}
                to={n.to}
                className={`flex flex-col items-center justify-center py-2.5 gap-0.5 text-[11px] transition-colors ${
                  active ? "text-primary" : "text-muted-foreground"
                }`}
              >
                <div
                  className={`h-8 w-14 grid place-items-center rounded-full ${
                    active ? "bg-primary-container text-primary-container-foreground" : ""
                  }`}
                >
                  <Icon size={20} />
                </div>
                <span className="truncate max-w-[64px]">{n.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
