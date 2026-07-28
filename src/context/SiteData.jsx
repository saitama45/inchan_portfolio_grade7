import { createContext, useContext, useEffect, useState } from 'react';
import { config, isGoogleConfigured } from '../config';
import { demoArtifacts } from '../data/demoArtifacts';
import { defaultProfile } from '../data/profile';
import { normalizeProfile } from '../lib/profileData';
import { loadPublicFeed } from '../lib/publicFeed';

const CACHE_KEY = 'portfolio.profile.v1';

/**
 * Rendered while the feed is still loading and nothing is cached. Every field is blank
 * so the page never shows the bundled sample identity as if it were the real student.
 */
const pendingProfile = {
  name: '',
  shortName: '',
  grade: '',
  tagline: '',
  introduction: '',
  mantra: '',
  photoFileId: '',
  photoPermissionId: '',
  quickFacts: [],
  sections: [],
  updatedAt: '',
};

function readCachedProfile() {
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    return raw ? normalizeProfile(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

function writeCachedProfile(profile) {
  try {
    window.localStorage.setItem(CACHE_KEY, JSON.stringify(profile));
  } catch {
    // Storage can be unavailable in private mode. The cache is only an optimisation.
  }
}

function createInitialState() {
  if (!isGoogleConfigured) {
    return {
      items: demoArtifacts,
      profile: normalizeProfile(defaultProfile),
      profileReady: true,
      loading: false,
      error: '',
      demo: true,
    };
  }

  // A cached profile lets repeat visits paint the real name immediately.
  const cached = readCachedProfile();
  return {
    items: [],
    profile: cached || pendingProfile,
    profileReady: Boolean(cached),
    loading: true,
    error: '',
    demo: false,
  };
}

const SiteDataContext = createContext(null);

/**
 * Loads the public JSONP feed once for the whole site. Both the published artifacts
 * and the editable profile details arrive in the same response.
 */
export function SiteDataProvider({ children }) {
  const [state, setState] = useState(createInitialState);

  useEffect(() => {
    if (!isGoogleConfigured) return undefined;
    let active = true;

    loadPublicFeed(config.publicFeedUrl)
      .then(({ items, profile }) => {
        if (!active) return;
        const nextProfile = normalizeProfile(profile);
        writeCachedProfile(nextProfile);
        setState({
          items,
          profile: nextProfile,
          profileReady: true,
          loading: false,
          error: '',
          demo: false,
        });
      })
      .catch((error) => {
        if (!active) return;
        setState((current) => ({
          items: [],
          // Keep whatever was cached; only fall back to the sample identity as a last resort.
          profile: current.profileReady ? current.profile : normalizeProfile(defaultProfile),
          profileReady: true,
          loading: false,
          error: error.message,
          demo: false,
        }));
      });

    return () => {
      active = false;
    };
  }, []);

  return <SiteDataContext.Provider value={state}>{children}</SiteDataContext.Provider>;
}

export function useSiteData() {
  return useContext(SiteDataContext) || createInitialState();
}
