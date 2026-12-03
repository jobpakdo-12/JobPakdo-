import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { useSite } from "../context/SiteContext";
import { getConsent, loadScript } from "../lib/consent";

const publicContent = /^\/(?:jobs(?:\/\d+)?|companies(?:\/\d+)?|blog(?:\/[^/]+)?|careers)?\/?$/i;

export default function AdSenseAutoAds() {
  const { pathname } = useLocation();
  const { settings } = useSite();
  const [consent, setConsent] = useState(getConsent);
  const { adsense_client: publisher, adsense_enabled: enabled, adsense_slot: slot } = settings;

  useEffect(() => {
    const onConsent = (event) => setConsent(event.detail);
    window.addEventListener("consent:changed", onConsent);
    return () => window.removeEventListener("consent:changed", onConsent);
  }, []);

  useEffect(() => {
    if (!enabled || slot || consent !== "accepted" || !/^ca-pub-\d{10,20}$/.test(publisher) || !publicContent.test(pathname)) return;

    loadScript(`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${publisher}`, { crossorigin: "anonymous" })
      .catch((error) => { console.warn("AdSense script could not load.", error); });
  }, [pathname, publisher, enabled, slot, consent]);

  return null;
}
