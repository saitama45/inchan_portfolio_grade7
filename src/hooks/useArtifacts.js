import { useSiteData } from '../context/SiteData';

export function useArtifacts() {
  const { items, loading, error, demo } = useSiteData();
  return { items, loading, error, demo };
}
