import { sortArtifacts } from './artifacts';

let callbackSequence = 0;

/** Resolves `{ items, profile }`. `profile` is null when the Sheet has no Profile tab. */
export function loadPublicFeed(url, timeoutMs = 12000) {
  if (!url) return Promise.resolve({ items: [], profile: null });

  return new Promise((resolve, reject) => {
    callbackSequence += 1;
    const callbackName = `portfolioFeed_${Date.now()}_${callbackSequence}`;
    const separator = url.includes('?') ? '&' : '?';
    const script = document.createElement('script');
    let settled = false;

    const cleanup = () => {
      delete window[callbackName];
      script.remove();
    };

    const timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new Error('The portfolio feed took too long to respond.'));
    }, timeoutMs);

    window[callbackName] = (payload) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      cleanup();
      const items = Array.isArray(payload?.items) ? payload.items : [];
      resolve({
        items: sortArtifacts(items.filter((item) => item?.status === 'published')),
        profile: payload?.profile && typeof payload.profile === 'object' ? payload.profile : null,
      });
    };

    script.onerror = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      cleanup();
      reject(new Error('The published work could not be loaded.'));
    };

    script.src = `${url}${separator}prefix=${encodeURIComponent(callbackName)}&_=${Date.now()}`;
    document.head.appendChild(script);
  });
}
