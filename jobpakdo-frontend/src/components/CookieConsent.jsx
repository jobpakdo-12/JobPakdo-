import React, { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import Button from "./ui/Button";
import { getConsent, setConsent, loadScript } from "../lib/consent";
import { useSite } from "../context/SiteContext";

/**
 * Asks for consent before enabling optional analytics and advertising.
 */
export default function CookieConsent() {
  const { settings, loaded } = useSite();
  const [choice, setChoice] = useState(getConsent());
  const loc = useLocation();
  const isPasswordReset = /^\/reset-password\/?$/i.test(loc.pathname);

  // Google Analytics (GA4) after consent; page views on every route change.
  useEffect(() => {
    const id = settings.ga_measurement_id;
    if (isPasswordReset || !id || choice !== "accepted") return;
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function gtag() { window.dataLayer.push(arguments); };
    loadScript(`https://www.googletagmanager.com/gtag/js?id=${id}`).then(() => {
      window.gtag("js", new Date());
      window.gtag("config", id, { send_page_view: false, anonymize_ip: true });
    }).catch(() => {});
  }, [isPasswordReset, settings.ga_measurement_id, choice]);

  useEffect(() => {
    if (!isPasswordReset && settings.ga_measurement_id && choice === "accepted" && window.gtag) {
      window.gtag("event", "page_view", { page_path: loc.pathname, page_title: document.title });
    }
  }, [isPasswordReset, loc.pathname, settings.ga_measurement_id, choice]);

  if (isPasswordReset || !loaded || choice) return null;

  const decide = (v) => {
    setConsent(v);
    setChoice(v);
  };

  return (
    <div className="fixed inset-x-0 bottom-16 z-50 px-4 pb-3 lg:bottom-0" role="region" aria-label="Cookie consent">
      <div className="mx-auto flex max-w-3xl flex-col gap-3 rounded-card border border-borderc bg-white p-4 shadow-lift sm:flex-row sm:items-center">
        <p className="flex-1 text-sm text-texts">
          We use essential cookies to run JobPakdo. With your permission we use browser storage for traffic analytics and optional advertising.{" "}
          <Link to="/cookies" className="font-semibold text-primary hover:underline">Cookie Policy</Link>
        </p>
        <div className="flex shrink-0 gap-2">
          <Button variant="secondary" size="sm" onClick={() => decide("declined")}>Essential only</Button>
          <Button size="sm" onClick={() => decide("accepted")}>Accept all</Button>
        </div>
      </div>
    </div>
  );
}
