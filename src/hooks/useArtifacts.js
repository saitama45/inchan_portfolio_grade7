import { useEffect, useState } from 'react';
import { config, isGoogleConfigured } from '../config';
import { demoArtifacts } from '../data/demoArtifacts';
import { loadPublishedArtifacts } from '../lib/publicFeed';

export function useArtifacts() {
  const [state, setState] = useState({
    items: isGoogleConfigured ? [] : demoArtifacts,
    loading: isGoogleConfigured,
    error: '',
    demo: !isGoogleConfigured,
  });

  useEffect(() => {
    if (!isGoogleConfigured) return undefined;
    let active = true;

    loadPublishedArtifacts(config.publicFeedUrl)
      .then((items) => {
        if (active) setState({ items, loading: false, error: '', demo: false });
      })
      .catch((error) => {
        if (active) {
          setState({ items: [], loading: false, error: error.message, demo: false });
        }
      });

    return () => {
      active = false;
    };
  }, []);

  return state;
}
