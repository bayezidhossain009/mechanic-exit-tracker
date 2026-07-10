import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";

import { AppShell } from "@/components/AppShell";
import { useProfile } from "@/hooks/use-profile";
import { profileRepository } from "@/repositories";

export const Route = createFileRoute("/settings/profile")({
  component: ProfileEdit,
});

function ProfileEdit() {
  const { t } = useTranslation();
  const nav = useNavigate();
  const { profile } = useProfile();
  const [floor, setFloor] = useState("");
  const [name, setName] = useState("");
  const [card, setCard] = useState("");
  const [phone, setPhone] = useState("");

  useEffect(() => {
    if (profile) {
      setFloor(profile.floor_number);
      setName(profile.supervisor_name);
      setCard(profile.supervisor_card);
      setPhone(profile.phone ?? "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.id]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    await profileRepository.upsert({
      floor_number: floor,
      supervisor_name: name,
      supervisor_card: card,
      phone: phone || undefined,
    });
    toast.success("Saved");
    nav({ to: "/settings" });
  }

  return (
    <AppShell title={t("settings.profile")}>
      <Link to="/settings" className="inline-flex items-center gap-1 text-sm text-muted-foreground mb-3">
        <ArrowLeft size={16} /> {t("common.back")}
      </Link>
      <form onSubmit={save} className="card-surface p-5 space-y-4">
        <F label={t("setup.floor")} v={floor} s={setFloor} />
        <F label={t("setup.supervisor")} v={name} s={setName} />
        <F label={t("setup.card")} v={card} s={setCard} />
        <F label={t("setup.phone")} v={phone} s={setPhone} />
        <button className="w-full rounded-full bg-primary text-primary-foreground py-3 font-medium">
          {t("common.save")}
        </button>
      </form>
    </AppShell>
  );
}

function F({ label, v, s }: { label: string; v: string; s: (v: string) => void }) {
  return (
    <label className="block">
      <span className="block text-sm text-foreground/80 mb-1.5">{label}</span>
      <input
        value={v}
        onChange={(e) => s(e.target.value)}
        className="w-full rounded-xl border border-input bg-background px-4 py-2.5 outline-none focus:border-primary"
      />
    </label>
  );
}