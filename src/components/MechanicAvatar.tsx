import { User } from "lucide-react";

import { toDisplayUri } from "@/services/StorageService";

export function MechanicAvatar({ src, name, size = 44 }: { src?: string; name?: string; size?: number }) {
  const displaySrc = toDisplayUri(src);
  if (displaySrc) {
    return (
      <img
        src={displaySrc}
        alt={name ?? "Mechanic"}
        className="rounded-full object-cover border border-border"
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <div
      className="rounded-full bg-primary-container text-primary-container-foreground grid place-items-center border border-border"
      style={{ width: size, height: size }}
    >
      <User size={size * 0.5} />
    </div>
  );
}
