// Cookie consent for optional cookies (analytics + ads). Essential cookies/storage are always on.
const KEY = "jp_cookie_consent"; // "accepted" | "declined"

export function getConsent() {
  try { return localStorage.getItem(KEY); } catch { return null; }
}

export function setConsent(value) {
  try { localStorage.setItem(KEY, value); } catch { /* storage blocked */ }
  window.dispatchEvent(new CustomEvent("consent:changed", { detail: value }));
}

/** Load an external script once. Resolves when loaded. */
const loaded = {};
export function loadScript(src, attrs = {}) {
  if (loaded[src]) return loaded[src];
  loaded[src] = new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = src;
    s.async = true;
    Object.entries(attrs).forEach(([k, v]) => s.setAttribute(k, v));
    s.onload = resolve;
    s.onerror = () => { delete loaded[src]; s.remove(); reject(new Error(`Failed to load ${src}`)); };
    document.head.appendChild(s);
  });
  return loaded[src];
}
