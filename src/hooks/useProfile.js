import { useSiteData } from '../context/SiteData';

/**
 * `ready` is false only while the profile is genuinely unknown. Render placeholders
 * rather than profile text in that window — the fields are blank on purpose.
 */
export function useProfile() {
  const { profile, profileReady } = useSiteData();
  return { profile, ready: profileReady };
}
