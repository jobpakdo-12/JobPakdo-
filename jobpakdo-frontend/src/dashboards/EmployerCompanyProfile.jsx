import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Upload, ExternalLink, BadgeCheck } from "lucide-react";
import DashboardShell from "../components/DashboardShell";
import { employerNav } from "./employerNav";
import { Label, Input, Select, Textarea } from "../components/ui/Form";
import Button from "../components/ui/Button";
import { CompanyLogo, Avatar } from "../components/ui/Avatar";
import { AsyncBlock, CardSkeletons } from "../components/ui/State";
import { useToast } from "../context/ToastContext";
import { useAuth } from "../context/AuthContext";
import { useApi } from "../hooks/useApi";
import { api } from "../lib/api";
import { INDUSTRIES } from "../data/static";

export default function EmployerCompanyProfile() {
  const { data: company, loading, error, reload, setData } = useApi("/employer/company");
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState("");
  const logoRef = useRef(null);
  const coverRef = useRef(null);
  const toast = useToast();
  const { refreshUser } = useAuth();

  useEffect(() => {
    if (company && !form) {
      setForm({
        name: company.name || "", website: company.website || "", industry: company.industry || "Other",
        size: company.size || "11-50", hq: company.hq || "", founded: company.founded || "", about: company.about || "",
      });
    }
  }, [company, form]);

  const save = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setErrors({ name: "Company name is required" });
      return;
    }
    setSaving(true);
    setErrors({});
    try {
      const res = await api.put("/employer/company", Object.fromEntries(Object.entries(form).map(([k, v]) => [k, typeof v === "string" ? v.trim() || null : v])));
      setData(res.data);
      refreshUser();
      toast("Company profile saved");
    } catch (err) {
      setErrors(Object.fromEntries(Object.entries(err.errors || {}).map(([k, v]) => [k, v[0]])));
      toast(err.message, "error");
    } finally {
      setSaving(false);
    }
  };

  const upload = (kind) => async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const max = kind === "logo" ? 2 : 4;
    if (file.size > max * 1024 * 1024) return toast(`Image must be under ${max} MB`, "error");
    setUploading(kind);
    try {
      const res = await api.post(`/employer/company/${kind}`, { [kind]: file });
      setData((c) => ({ ...c, ...res.data }));
      refreshUser();
      toast(res.message);
    } catch (err) {
      toast(err.field?.(kind) || err.message, "error");
    } finally {
      setUploading("");
    }
  };

  const f = (k) => ({ value: form?.[k] ?? "", onChange: (e) => setForm({ ...form, [k]: e.target.value }) });
  const industries = form && !INDUSTRIES.includes(form.industry) ? [form.industry, ...INDUSTRIES] : INDUSTRIES;

  return (
    <DashboardShell
      nav={employerNav}
      title="Company Profile"
      actions={company && <Button as={Link} to={`/companies/${company.id}`} variant="ghost" size="sm" icon={ExternalLink} className="hidden sm:inline-flex">View public page</Button>}
    >
      <AsyncBlock loading={loading} error={error} onRetry={reload} hasData={!!company && !!form} skeleton={<CardSkeletons count={2} className="grid gap-6 lg:grid-cols-[1fr_320px]" itemClass="h-96" />}>
        {form && company && (
          <form onSubmit={save} className="grid gap-6 lg:grid-cols-[1fr_320px]" noValidate>
            <div className="space-y-5 rounded-card border border-borderc bg-white p-6 shadow-softer">
              {company.verified ? (
                <p className="flex items-center gap-1.5 text-sm font-medium text-primary"><BadgeCheck size={16} /> Verified employer</p>
              ) : (
                <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-700">Verification pending — complete every field to speed up review.</p>
              )}
              <div><Label required>Company name</Label><Input {...f("name")} error={errors.name} /></div>
              <div><Label>Website</Label><Input {...f("website")} placeholder="www.yourcompany.com" error={errors.website} /></div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Industry</Label>
                  <Select {...f("industry")}>{industries.map((i) => <option key={i}>{i}</option>)}</Select>
                </div>
                <div>
                  <Label>Company size</Label>
                  <Select {...f("size")}>
                    <option>1-10</option><option>11-50</option><option>51-200</option><option>200+</option>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div><Label>Headquarters</Label><Input {...f("hq")} placeholder="Bengaluru, India" /></div>
                <div><Label>Founded</Label><Input {...f("founded")} placeholder="2018" maxLength={10} /></div>
              </div>
              <div><Label>About the company</Label><Textarea rows={5} maxLength={5000} {...f("about")} error={errors.about} /></div>
              <Button type="submit" size="md" loading={saving}>Save Changes</Button>
            </div>

            <div className="space-y-5">
              <div className="rounded-card border border-borderc bg-white p-5 text-center shadow-softer">
                {company.logo_url ? (
                  <Avatar src={company.logo_url} name={form.name} className="mx-auto h-20 w-20 rounded-2xl border border-borderc" />
                ) : (
                  <CompanyLogo name={form.name || "Company"} className="mx-auto h-20 w-20 rounded-2xl border border-borderc" textClassName="text-2xl" />
                )}
                <input ref={logoRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={upload("logo")} />
                <Button type="button" variant="secondary" size="sm" fullWidth className="mt-4" icon={Upload} loading={uploading === "logo"} onClick={() => logoRef.current?.click()}>
                  Upload New Logo
                </Button>
                <p className="mt-2 text-xs text-texts">Square PNG/JPG, max 2 MB</p>
              </div>
              <div className="rounded-card border border-borderc bg-white p-5 shadow-softer">
                <p className="text-sm font-semibold text-textp">Cover Image</p>
                {company.cover_url ? (
                  <img src={company.cover_url} alt="Cover" className="mt-3 h-24 w-full rounded-xl object-cover" />
                ) : (
                  <div className="mt-3 h-24 rounded-xl bg-gradient-to-r from-primary to-primary-dark" />
                )}
                <input ref={coverRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={upload("cover")} />
                <Button type="button" variant="secondary" size="sm" fullWidth className="mt-4" icon={Upload} loading={uploading === "cover"} onClick={() => coverRef.current?.click()}>
                  Change Cover
                </Button>
                <p className="mt-2 text-xs text-texts">Wide image (1500×400), max 4 MB</p>
              </div>
            </div>
          </form>
        )}
      </AsyncBlock>
    </DashboardShell>
  );
}
