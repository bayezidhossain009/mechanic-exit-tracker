import { Capacitor } from "@capacitor/core";

/** True when running inside a native shell (Android / iOS). */
export function isNativePlatform(): boolean {
  return Capacitor.isNativePlatform();
}

export function currentPlatform(): "web" | "android" | "ios" {
  const p = Capacitor.getPlatform();
  if (p === "android" || p === "ios") return p;
  return "web";
}

export function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof document !== "undefined";
}