import { sortArtifacts } from './artifacts';

let callbackSequence = 0;

export function loadPublishedArtifacts(url, timeoutMs = 12000) {
  if (!url) return Promise.resolve([]);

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
      resolve(sortArtifacts(items.filter((item) => item?.status === 'published')));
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
