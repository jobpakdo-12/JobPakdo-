import React, { useEffect, useRef, useState } from "react";
import { api } from "../lib/api";
import { useSite } from "../context/SiteContext";
import { getConsent, loadScript } from "../lib/consent";

/**
 * Advertising slot. Shows the platform's own ad campaigns (Admin → Ads) for this placement;
 * falls back to Google AdSense when configured and the visitor accepted ad cookies.
 * Renders nothing when there is nothing to show.
 */
export default function AdSlot({ placement, className = "" }) {
  const { settings } = useSite();
  const [ad, setAd] = useState(null);
  const [checked, setChecked] = useState(false);
  const [consent, setConsentState] = useState(getConsent());
  const insRef = useRef(null);

  useEffect(() => {
    let alive = true;
    api.get("/ads", { placement })
      .then((res) => {
        if (!alive) return;
        const ads = res.data?.ads || [];
        setAd(ads.length ? ads[Math.floor(Math.random() * ads.length)] : null);
      })
      .catch(() => {})
      .finally(() => alive && setChecked(true));
    const onConsent = (e) => setConsentState(e.detail);
    window.addEventListener("consent:changed", onConsent);
    return () => { alive = false; window.removeEventListener("consent:changed", onConsent); };
  }, [placement]);

  const useAdsense = checked && !ad && settings.adsense_enabled && settings.adsense_client && settings.adsense_slot && consent === "accepted";

  useEffect(() => {
    if (!useAdsense) return;
    const slot = insRef.current;
    let active = true;
    loadScript(`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${settings.adsense_client}`, { crossorigin: "anonymous" })
      .then(() => {
        if (!active || !slot?.isConnected || slot.dataset.adsbygoogleStatus) return;
        try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (error) { console.warn("AdSense placement could not initialize.", error); }
      })
      .catch((error) => { console.warn("AdSense script could not load.", error); });
    return () => { active = false; };
  }, [useAdsense, settings.adsense_client, settings.adsense_slot]);

  const open = async () => {
    try {
      const res = await api.post(`/ads/${ad.id}/click`);
      const url = res.data?.link_url;
      if (url) window.open(url, "_blank", "noopener,noreferrer");
    } catch { /* ignore */ }
  };

  if (ad) {
    return (
      <aside className={`overflow-hidden rounded-card border border-borderc bg-white shadow-softer ${className}`} aria-label="Sponsored">
        <button onClick={open} className="block w-full text-left">
          {ad.banner_image && <img src={ad.banner_image} alt="" loading="lazy" className="max-h-56 w-full object-cover" />}
          <div className="flex items-center justify-between gap-3 px-4 py-3">
            <p className="text-sm font-semibold text-textp">{ad.title}</p>
            <span className="shrink-0 rounded-pill bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-texts">Sponsored</span>
          </div>
        </button>
      </aside>
    );
  }

  if (useAdsense) {
    return (
      <aside className={className} aria-label="Advertisement">
        <ins
          key={`${settings.adsense_client}:${settings.adsense_slot}`}
          ref={insRef}
          className="adsbygoogle block"
          style={{ display: "block" }}
          data-ad-client={settings.adsense_client}
          data-ad-slot={settings.adsense_slot}
          data-ad-format="auto"
          data-full-width-responsive="true"
        />
      </aside>
    );
  }

  return null;
}
