import React, { useEffect, useState } from "react";
import DashboardShell from "../components/DashboardShell";
import { adminNav } from "./adminNav";
import { Tabs } from "../components/ui/Misc";
import { Checkbox, Label, Input, Textarea } from "../components/ui/Form";
import Button from "../components/ui/Button";
import { AsyncBlock, CardSkeletons } from "../components/ui/State";
import { SecurityForm } from "../components/AccountSettings";
import { useToast } from "../context/ToastContext";
import { useApi } from "../hooks/useApi";
import { api } from "../lib/api";

export default function AdminSettings() {
  const [tab, setTab] = useState("Moderation");
  const { data, loading, error, reload, setData } = useApi("/admin/settings");
  const [settings, setSettings] = useState(null);
  const [prices, setPrices] = useState({});
  const [saving, setSaving] = useState(false);
  const toast = useToast();

  useEffect(() => {
    if (data) {
      setSettings(data.settings);
      setPrices(Object.fromEntries(data.plans.map((p) => [p.slug, { price_monthly: p.price_monthly, price_yearly: p.price_yearly }])));
    }
  }, [data]);

  const [errors, setErrors] = useState({});
  const save = async (e, extra = {}) => {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    try {
      const res = await api.put("/admin/settings", { ...settings, ...extra });
      setData(res.data);
      toast("Platform settings saved");
    } catch (err) {
      setErrors(Object.fromEntries(Object.entries(err.errors || {}).map(([k, v]) => [k, v[0]])));
      toast(err.message, "error");
    } finally {
      setSaving(false);
    }
  };

  const savePrices = (e) =>
    save(e, {
      plans: Object.entries(prices).map(([slug, p]) => ({ slug, price_monthly: Number(p.price_monthly) || 0, price_yearly: Number(p.price_yearly) || 0 })),
    });

  const s = settings;
  const set = (k, v) => setSettings({ ...settings, [k]: v });

  return (
    <DashboardShell nav={adminNav} title="Platform Settings">
      <Tabs tabs={["Moderation", "Company & Legal", "Monetization", "General", "My Account"]} active={tab} onChange={setTab} />

      <div className="mt-6 max-w-xl rounded-card border border-borderc bg-white p-6 shadow-softer">
        {tab === "My Account" ? (
          <SecurityForm />
        ) : (
          <AsyncBlock loading={loading} error={error} onRetry={reload} hasData={!!s} skeleton={<CardSkeletons count={3} className="space-y-3" itemClass="h-8" />}>
            {s && tab === "Moderation" && (
              <form onSubmit={save} className="space-y-4">
                <div><Checkbox label="Auto-approve new job posts" checked={!!s.auto_approve} onChange={(v) => set("auto_approve", v)} /></div>
                <div><Checkbox label="Require employer verification before jobs go live" checked={!!s.require_verification} onChange={(v) => set("require_verification", v)} /></div>
                <div><Checkbox label="Require users to verify their email before applying, posting or messaging" checked={!!s.require_email_verification} onChange={(v) => set("require_email_verification", v)} /></div>
                <div>
                  <Label>Premium early access (hours)</Label>
                  <Input type="number" min={0} max={168} value={s.premium_early_access_hours} onChange={(e) => set("premium_early_access_hours", Number(e.target.value))} error={errors.premium_early_access_hours} />
                  <p className="mt-1 text-xs text-texts">New jobs are visible only to Premium members for this many hours. 0 switches the perk off.</p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div><Label>Free employer live-job limit</Label><Input type="number" min={0} value={s.free_employer_job_limit} onChange={(e) => set("free_employer_job_limit", Number(e.target.value))} /></div>
                  <div><Label>Free seeker saved-job limit</Label><Input type="number" min={0} value={s.free_saved_jobs_limit} onChange={(e) => set("free_saved_jobs_limit", Number(e.target.value))} /></div>
                </div>
                <Button type="submit" size="md" loading={saving}>Save Settings</Button>
              </form>
            )}
            {s && tab === "Monetization" && (
              <form onSubmit={savePrices} className="space-y-5">
                <div><Checkbox label="Enable Google AdSense" checked={!!s.adsense_enabled} onChange={(v) => set("adsense_enabled", v)} /></div>
                <div className="grid grid-cols-2 gap-4">
                  <div><Label>AdSense publisher ID</Label><Input placeholder="ca-pub-…" value={s.adsense_client || ""} onChange={(e) => set("adsense_client", e.target.value.trim())} error={errors.adsense_client} /></div>
                  <div><Label>AdSense ad slot ID (optional)</Label><Input placeholder="1234567890" value={s.adsense_slot || ""} onChange={(e) => set("adsense_slot", e.target.value.trim())} error={errors.adsense_slot} /></div>
                </div>
                <div><Label>Google Analytics measurement ID</Label><Input placeholder="G-XXXXXXXXXX" value={s.ga_measurement_id || ""} onChange={(e) => set("ga_measurement_id", e.target.value.trim())} error={errors.ga_measurement_id} /></div>
                <p className="text-xs text-texts">Analytics and AdSense load only for visitors who accept optional cookies.</p>
                <div className="grid grid-cols-2 gap-4">
                  <div><Label>GST rate (%)</Label><Input type="number" min={0} max={28} value={s.gst_percent} onChange={(e) => set("gst_percent", Number(e.target.value))} error={errors.gst_percent} /></div>
                  <div><Label>GSTIN</Label><Input placeholder="23ABCDE1234F1Z5" value={s.gstin || ""} onChange={(e) => set("gstin", e.target.value.trim().toUpperCase())} error={errors.gstin} /></div>
                </div>
                <p className="text-xs text-texts">Plan prices below include GST. Invoices show the GST breakup.</p>
                {data.plans.filter((p) => p.slug !== "free").map((p) => (
                  <div key={p.slug} className="grid grid-cols-2 gap-4">
                    <div><Label>{p.name} price (₹/month)</Label><Input type="number" min={0} value={prices[p.slug]?.price_monthly ?? ""} onChange={(e) => setPrices({ ...prices, [p.slug]: { ...prices[p.slug], price_monthly: e.target.value } })} /></div>
                    <div><Label>{p.name} price (₹/year)</Label><Input type="number" min={0} value={prices[p.slug]?.price_yearly ?? ""} onChange={(e) => setPrices({ ...prices, [p.slug]: { ...prices[p.slug], price_yearly: e.target.value } })} /></div>
                  </div>
                ))}
                <Button type="submit" size="md" loading={saving}>Save Settings</Button>
              </form>
            )}
            {s && tab === "General" && (
              <form onSubmit={save} className="space-y-4">
                <div><Checkbox label="Maintenance mode (only admins can use the site)" checked={!!s.maintenance_mode} onChange={(v) => set("maintenance_mode", v)} /></div>
                <Button type="submit" size="md" loading={saving}>Save Settings</Button>
              </form>
            )}
            {s && tab === "Company & Legal" && (
              <form onSubmit={(e) => save(e, { legal_updated_at: s.legal_updated_at || new Date().toISOString().slice(0, 10) })} className="space-y-4" noValidate>
                <p className="text-xs text-texts">Shown on the Contact page, footer, legal pages and invoices. Anything left empty is hidden.</p>
                <div><Label>Company legal name</Label><Input placeholder="Your Company Private Limited" value={s.company_legal_name || ""} onChange={(e) => set("company_legal_name", e.target.value)} error={errors.company_legal_name} /></div>
                <div><Label>Registered address</Label><Textarea rows={3} value={s.company_address || ""} onChange={(e) => set("company_address", e.target.value)} error={errors.company_address} /></div>
                <div className="grid grid-cols-2 gap-4">
                  <div><Label>Support email</Label><Input type="email" value={s.support_email || ""} onChange={(e) => set("support_email", e.target.value)} error={errors.support_email} /></div>
                  <div><Label>Support phone</Label><Input value={s.support_phone || ""} onChange={(e) => set("support_phone", e.target.value)} error={errors.support_phone} /></div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div><Label>Grievance officer name</Label><Input value={s.grievance_officer_name || ""} onChange={(e) => set("grievance_officer_name", e.target.value)} error={errors.grievance_officer_name} /></div>
                  <div><Label>Grievance officer email</Label><Input type="email" value={s.grievance_officer_email || ""} onChange={(e) => set("grievance_officer_email", e.target.value)} error={errors.grievance_officer_email} /></div>
                </div>
                <div><Label>Legal pages last updated</Label><Input type="date" value={(s.legal_updated_at || "").slice(0, 10)} onChange={(e) => set("legal_updated_at", e.target.value)} error={errors.legal_updated_at} /></div>
                <div className="grid grid-cols-2 gap-4">
                  <div><Label>Careers email</Label><Input type="email" value={s.careers_email || ""} onChange={(e) => set("careers_email", e.target.value)} error={errors.careers_email} /></div>
                  <div>
                    <Label>Careers company ID</Label>
                    <Input type="number" min={1} value={s.careers_company_id || ""} onChange={(e) => set("careers_company_id", e.target.value ? Number(e.target.value) : null)} error={errors.careers_company_id} />
                    <p className="mt-1 text-xs text-texts">Your own company page on JobPakdo — its open jobs appear on /careers.</p>
                  </div>
                </div>
                {[["social_linkedin", "LinkedIn URL"], ["social_twitter", "X (Twitter) URL"], ["social_instagram", "Instagram URL"], ["social_facebook", "Facebook URL"], ["social_youtube", "YouTube URL"]].map(([k, l]) => (
                  <div key={k}><Label>{l}</Label><Input placeholder="https://…" value={s[k] || ""} onChange={(e) => set(k, e.target.value.trim())} error={errors[k]} /></div>
                ))}
                <Button type="submit" size="md" loading={saving}>Save Settings</Button>
              </form>
            )}
          </AsyncBlock>
        )}
      </div>
    </DashboardShell>
  );
}
