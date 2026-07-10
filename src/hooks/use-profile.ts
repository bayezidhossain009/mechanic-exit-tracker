import { profileRepository } from "@/repositories";
import type { FloorProfile } from "@/models";
import { useRepoQuery } from "./use-repo-query";
import { useHydrated } from "./use-hydrated";

export function useProfile(): { profile: FloorProfile | undefined; loading: boolean } {
  const hydrated = useHydrated();
  const profile = useRepoQuery<FloorProfile | undefined>(
    () => profileRepository.get(),
    [],
  );
  const loading = !hydrated || profile === undefined;
  return { profile, loading };
}
