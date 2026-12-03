import React, { useEffect, useState } from "react";
import { Megaphone, X, Wrench } from "lucide-react";
import Header from "./Header";
import Footer from "./Footer";
import BottomNav from "./BottomNav";
import VerifyEmailBanner from "./VerifyEmailBanner";
import { api } from "../lib/api";

const DISMISS_KEY = "jp_dismissed_announcements";

function readDismissed() {
  try { return JSON.parse(localStorage.getItem(DISMISS_KEY) || "[]"); } catch { return []; }
}

export default function Layout({ children, hideFooter = false }) {
  const [announcement, setAnnouncement] = useState(null);
  const [maintenance, setMaintenance] = useState(null);

  useEffect(() => {
    let alive = true;
    api.get("/announcements").then((res) => {
      const dismissed = readDismissed();
      const a = (res.data || []).find((x) => !dismissed.includes(x.id));
      if (alive) setAnnouncement(a || null);
    }).catch(() => {});
    const onMaint = (e) => setMaintenance(e.detail || "We're performing scheduled maintenance.");
    window.addEventListener("app:maintenance", onMaint);
    return () => { alive = false; window.removeEventListener("app:maintenance", onMaint); };
  }, []);

  const dismiss = () => {
    try { localStorage.setItem(DISMISS_KEY, JSON.stringify([...readDismissed(), announcement.id])); } catch { /* ignore */ }
    setAnnouncement(null);
  };

  return (
    <div className="flex min-h-screen flex-col bg-bg">
      {maintenance && (
        <div className="flex items-center justify-center gap-2 bg-amber-500 px-4 py-2 text-center text-sm font-medium text-white">
          <Wrench size={15} /> {maintenance}
        </div>
      )}
      {announcement && (
        <div className="flex items-center justify-center gap-3 bg-primary px-4 py-2 text-sm text-white">
          <Megaphone size={15} className="shrink-0" />
          <p className="text-center"><strong>{announcement.title}</strong> — {announcement.message}</p>
          <button onClick={dismiss} aria-label="Dismiss announcement" className="shrink-0 opacity-80 hover:opacity-100"><X size={15} /></button>
        </div>
      )}
      <VerifyEmailBanner />
      <Header />
      <main className="flex-1 pb-16 lg:pb-0">{children}</main>
      {!hideFooter && <Footer />}
      <BottomNav />
    </div>
  );
}
