/**
 * UUID + timestamp helpers. Uses browser crypto.randomUUID when available,
 * falling back to a random+time string on older runtimes.
 */
export function uid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return "id-" + Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export function nowISO(): string {
  return new Date().toISOString();
}