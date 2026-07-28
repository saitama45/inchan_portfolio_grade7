import { createContext, useContext, useEffect, useState } from 'react';
import { config, isGoogleConfigured } from '../config';
import { demoArtifacts } from '../data/demoArtifacts';
import { defaultProfile } from '../data/profile';
import { normalizeProfile } from '../lib/profileData';
import { loadPublicFeed } from '../lib/publicFeed';

const fallbackState = {
  items: isGoogleConfigured ? [] : demoArtifacts,
  profile: normalizeProfile(defaultProfile),
  loading: isGoogleConfigured,
  error: '',
  demo: !isGoogleConfigured,
};

const SiteDataContext = createContext(fallbackState);

/**
 * Loads the public JSONP feed once for the whole site. Both the published artifacts
 * and the editable profile details arrive in the same response.
 */
export function SiteDataProvider({ children }) {
  const [state, setState] = useState(fallbackState);

  useEffect(() => {
    if (!isGoogleConfigured) return undefined;
    let active = true;

    loadPublicFeed(config.publicFeedUrl)
      .then(({ items, profile }) => {
        if (!active) return;
        setState({
          items,
          profile: normalizeProfile(profile),
          loading: false,
          error: '',
          demo: false,
        });
      })
      .catch((error) => {
        if (!active) return;
        setState({
          items: [],
          profile: normalizeProfile(defaultProfile),
          loading: false,
          error: error.message,
          demo: false,
        });
      });

    return () => {
      active = false;
    };
  }, []);

  return <SiteDataContext.Provider value={state}>{children}</SiteDataContext.Provider>;
}

export function useSiteData() {
  return useContext(SiteDataContext);
}
