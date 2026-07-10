import { createFileRoute } from "@tanstack/react-router";
import { Plus, Pencil, Trash2, Search, ArrowLeft, Camera } from "lucide-react";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { AppShell } from "@/components/AppShell";
import { MechanicAvatar } from "@/components/MechanicAvatar";
import { useRepoQuery } from "@/hooks/use-repo-query";
import type { Mechanic } from "@/models";
import { mechanicRepository } from "@/repositories";
import { PhotoService } from "@/services/PhotoService";

export const Route = createFileRoute("/mechanics")({
  component: MechanicsPage,
});

function MechanicsPage() {
  const { t } = useTranslation();
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<Mechanic | null>(null);
  const [creating, setCreating] = useState(false);

  const list = useRepoQuery<Mechanic[]>(() => mechanicRepository.list(), []);

  const filtered = useMemo(() => {
    if (!list) return [];
    const s = q.trim().toLowerCase();
    if (!s) return list;
    return list.filter(
      (m) => m.name.toLowerCase().includes(s) || m.card_number.toLowerCase().includes(s),
    );
  }, [list, q]);

  if (creating || editing) {
    return (
      <MechanicForm
        initial={editing ?? undefined}
        onDone={() => {
          setCreating(false);
          setEditing(null);
        }}
      />
    );
  }

  return (
    <AppShell title={t("mechanics.title")}>
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t("mechanics.search")}
              className="w-full rounded-full border border-input bg-card pl-9 pr-4 py-2.5 outline-none focus:border-primary"
            />
          </div>
          <button
            onClick={() => setCreating(true)}
            className="rounded-full bg-primary text-primary-foreground p-3"
            aria-label={t("mechanics.add")}
          >
            <Plus size={20} />
          </button>
        </div>

        {(!filtered || filtered.length === 0) && (
          <div className="card-surface p-8 text-center text-muted-foreground">{t("mechanics.empty")}</div>
        )}

        <ul className="space-y-2">
          {filtered.map((m) => (
            <li key={m.id} className="card-surface p-3 flex items-center gap-3">
              <MechanicAvatar src={m.photo_uri} name={m.name} />
              <div className="flex-1 min-w-0">
                <div className="font-medium truncate">{m.name}</div>
                <div className="text-xs text-muted-foreground truncate">
                  #{m.card_number}{m.designation ? " · " + m.designation : ""}
                </div>
              </div>
              <button
                onClick={() => setEditing(m)}
                className="p-2 rounded-full hover:bg-muted"
                aria-label={t("common.edit")}
              >
                <Pencil size={18} />
              </button>
              <button
                onClick={async () => {
                  if (confirm(t("mechanics.confirmDelete"))) {
                    await mechanicRepository.remove(m.id);
                    toast.success("Deleted");
                  }
                }}
                className="p-2 rounded-full hover:bg-muted text-destructive"
                aria-label={t("common.delete")}
              >
                <Trash2 size={18} />
              </button>
            </li>
          ))}
        </ul>
      </div>
    </AppShell>
  );
}

function MechanicForm({ initial, onDone }: { initial?: Mechanic; onDone: () => void }) {
  const { t } = useTranslation();
  const [name, setName] = useState(initial?.name ?? "");
  const [card, setCard] = useState(initial?.card_number ?? "");
  const [phone, setPhone] = useState(initial?.phone ?? "");
  const [designation, setDesignation] = useState(initial?.designation ?? "");
  const [photoUri, setPhotoUri] = useState<string | undefined>(initial?.photo_uri);
  const [saving, setSaving] = useState(false);
  const [capturing, setCapturing] = useState(false);

  async function pickPhoto() {
    setCapturing(true);
    try {
      const result = await PhotoService.capture();
      if (result) setPhotoUri(result.uri);
    } catch (err) {
      console.error(err);
      toast.error("Could not capture photo");
    } finally {
      setCapturing(false);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !card.trim()) {
      toast.error(t("setup.required"));
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        card_number: card.trim(),
        phone: phone.trim() || undefined,
        designation: designation.trim() || undefined,
        photo_uri: photoUri,
      };
      if (initial) {
        await mechanicRepository.update(initial.id, payload);
      } else {
        await mechanicRepository.create(payload);
      }
      toast.success("Saved");
      onDone();
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppShell title={initial ? t("mechanics.edit") : t("mechanics.add")}>
      <button onClick={onDone} className="inline-flex items-center gap-1 text-sm text-muted-foreground mb-3">
        <ArrowLeft size={16} /> {t("common.back")}
      </button>
      <form onSubmit={submit} className="card-surface p-5 space-y-4">
        <div className="flex flex-col items-center gap-3">
          <MechanicAvatar src={photoUri} name={name} size={96} />
          <button
            type="button"
            onClick={pickPhoto}
            disabled={capturing}
            className="cursor-pointer inline-flex items-center gap-2 rounded-full bg-primary-container text-primary-container-foreground px-4 py-2 text-sm font-medium disabled:opacity-60"
          >
            <Camera size={16} />
            {capturing ? "..." : t("mechanics.choose")}
          </button>
        </div>
        <FieldInput label={t("mechanics.name") + " *"} value={name} onChange={setName} />
        <FieldInput label={t("mechanics.card") + " *"} value={card} onChange={setCard} />
        <FieldInput label={t("mechanics.phone")} value={phone} onChange={setPhone} type="tel" />
        <FieldInput label={t("mechanics.designation")} value={designation} onChange={setDesignation} />
        <button
          type="submit"
          disabled={saving}
          className="w-full rounded-full bg-primary text-primary-foreground py-3 font-medium disabled:opacity-60"
        >
          {saving ? "Saving..." : t("mechanics.save")}
        </button>
      </form>
    </AppShell>
  );
}

function FieldInput({
  label,
  value,
  onChange,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
}) {
  return (
    <label className="block">
      <span className="block text-sm text-foreground/80 mb-1.5">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-input bg-background px-4 py-2.5 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
      />
    </label>
  );
}