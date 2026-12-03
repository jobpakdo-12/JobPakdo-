import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { API_URL } from "../lib/api";
import { getConsent } from "../lib/consent";

const visitorKey = "jp_traffic_visitor";
const staticPages = /^\/(?:jobs|companies|blog|pricing|contact|help|about|careers|terms|privacy|cookies|feed|messages|login|register|forgot-password|(?:seeker|employer)\/(?:dashboard|applied|saved|resume|notifications|settings|jobs|applications|search|company|posts|subscription))?$/;

function trackedPage(pathname) {
  const path = pathname.replace(/\/+$/, "") || "/";
  if (staticPages.test(path) || /^\/(jobs|companies)\/\d{1,20}$/.test(path)) return path;
  if (/^\/blog\/[^/]+$/.test(path)) return "/blog/:slug";
  if (/^\/profile\/[^/]+$/.test(path)) return "/profile/:id";
  return null;
}

export default function TrafficTracker() {
  const { pathname } = useLocation();
  const [consent, setConsent] = useState(getConsent);
  const lastPath = useRef(null);

  useEffect(() => {
    const onConsent = (event) => setConsent(event.detail);
    const onStorage = () => setConsent(getConsent());
    window.addEventListener("consent:changed", onConsent);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("consent:changed", onConsent);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  useEffect(() => {
    if (consent !== "accepted") {
      lastPath.current = null;
      try { localStorage.removeItem(visitorKey); } catch { /* storage restricted */ }
      return;
    }
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    const page = trackedPage(pathname);
    if (!page) return;

    try {
      let visitor = localStorage.getItem(visitorKey);
      if (!visitor) {
        visitor = crypto.randomUUID();
        localStorage.setItem(visitorKey, visitor);
      }
      void fetch(`${API_URL}/traffic/views`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "omit",
        referrerPolicy: "no-referrer",
        keepalive: true,
        body: JSON.stringify({ page, visitor, id: crypto.randomUUID() }),
      }).catch(() => {});
    } catch { /* Analytics must never interrupt navigation. */ }
  }, [pathname, consent]);

  return null;
}
