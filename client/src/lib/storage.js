/** Safe wrappers: storage can throw in private mode or when full. */
function wrap(getStore) {
  return {
    get(key, fallback = null) {
      try {
        const raw = getStore()?.getItem(key);
        return raw == null ? fallback : JSON.parse(raw);
      } catch {
        return fallback;
      }
    },
    set(key, value) {
      try {
        getStore()?.setItem(key, JSON.stringify(value));
      } catch {
        /* ignore */
      }
    },
    remove(key) {
      try {
        getStore()?.removeItem(key);
      } catch {
        /* ignore */
      }
    },
  };
}

export const local = wrap(() => (typeof window === 'undefined' ? null : window.localStorage));
export const session = wrap(() => (typeof window === 'undefined' ? null : window.sessionStorage));

export const KEYS = {
  createDraft: 'knowme:create-draft:v1',
  attempt: (slug) => `knowme:attempt:${slug}`,
  ownerToken: (slug) => `knowme:owner:${slug}`,
  lastNickname: 'knowme:nickname',
};
