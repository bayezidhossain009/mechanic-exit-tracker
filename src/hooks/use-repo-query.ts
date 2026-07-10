/**
 * Reactive query hook backed by the repository layer. Reruns whenever any
 * mutation emits {@link emitDataChanged} and only executes on the client to
 * stay SSR-safe.
 */
import { useEffect, useRef, useState } from "react";

import { useDataVersion } from "@/repositories/events";
import { useHydrated } from "./use-hydrated";

export function useRepoQuery<T>(
  fetcher: () => Promise<T>,
  deps: readonly unknown[],
  options: { enabled?: boolean } = {},
): T | undefined {
  const hydrated = useHydrated();
  const version = useDataVersion();
  const [data, setData] = useState<T | undefined>(undefined);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  const enabled = options.enabled ?? true;

  useEffect(() => {
    if (!hydrated || !enabled) return;
    let cancelled = false;
    fetcherRef.current().then(
      (result) => {
        if (!cancelled) setData(result);
      },
      (err: unknown) => {
        console.error("[useRepoQuery] fetcher failed", err);
      },
    );
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, enabled, version, ...deps]);

  return data;
}