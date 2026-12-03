import React, { useEffect, useRef } from "react";
import { useSite } from "../context/SiteContext";
import { loadScript } from "../lib/consent";

/**
 * Cloudflare Turnstile bot check. Renders nothing unless the API has a site key configured.
 * onToken(token) fires when solved (and with "" when it expires).
 */
export default function Turnstile({ onToken, resetKey }) {
  const { settings } = useSite();
  const siteKey = settings.turnstile_site_key;
  const box = useRef(null);
  const widget = useRef(null);

  useEffect(() => {
    if (!siteKey || !box.current) return;
    let cancelled = false;
    loadScript("https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit").then(() => {
      if (cancelled || !window.turnstile || !box.current) return;
      widget.current = window.turnstile.render(box.current, {
        sitekey: siteKey,
        callback: (t) => onToken(t),
        "expired-callback": () => onToken(""),
        "error-callback": () => onToken(""),
      });
    }).catch(() => {});
    return () => {
      cancelled = true;
      if (widget.current && window.turnstile) window.turnstile.remove(widget.current);
      widget.current = null;
    };
  }, [siteKey, resetKey]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!siteKey) return null;
  return <div ref={box} className="min-h-[65px]" />;
}

/** True when the form must wait for a Turnstile token before submitting. */
export function useCaptchaRequired() {
  const { settings } = useSite();
  return !!settings.turnstile_site_key;
}
