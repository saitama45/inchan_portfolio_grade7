import { useSiteData } from '../context/SiteData';

export function useProfile() {
  return useSiteData().profile;
}
