/**
 * Tiny event bus used to invalidate observed queries after mutations.
 * Every mutating repository call emits {@link emitDataChanged}. UI hooks
 * subscribe via {@link useDataVersion} and re-fetch when the version bumps.
 */
import { useSyncExternalStore } from "react";

const listeners = new Set<() => void>();
let version = 0;

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot(): number {
  return version;
}

export function emitDataChanged(): void {
  version += 1;
  for (const listener of listeners) listener();
}

export function useDataVersion(): number {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}