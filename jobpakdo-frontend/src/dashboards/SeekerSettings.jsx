import React, { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Plus, Trash2 } from "lucide-react";
import DashboardShell from "../components/DashboardShell";
import { seekerNav } from "./seekerNav";
import { Label, Input, Select, Textarea } from "../components/ui/Form";
import Button from "../components/ui/Button";
import { Tabs } from "../components/ui/Misc";
import { AccountForm, PreferencesForm, SecurityForm, PrivacyForm, BillingPanel } from "../components/AccountSettings";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { api } from "../lib/api";
import { splitList } from "../lib/format";

const TABS = ["Profile", "Account", "Notifications", "Security", "Billing", "Privacy"];

export default function SeekerSettings() {
  const [params, setParams] = useSearchParams();
  const tab = TABS.includes(params.get("tab")) ? params.get("tab") : "Profile";

  return (
    <DashboardShell nav={seekerNav} title="Settings">
      <Tabs tabs={TABS} active={tab} onChange={(t) => setParams({ tab: t })} />
      <div className={`mt-6 rounded-card border border-borderc bg-white p-6 shadow-softer ${tab === "Profile" ? "max-w-3xl" : "max-w-xl"}`}>
        {tab === "Profile" && <ProfileEditor />}
        {tab === "Account" && <AccountForm />}
        {tab === "Notifications" && (
          <PreferencesForm options={[["job_alerts", "Job alerts — email me new jobs that match my skills"], ["application_updates", "Application updates — shortlist, interview and offer emails"], ["weekly_digest", "Weekly summary email"], ["feedback_contact", "Feedback requests about my application experience"], ["marketing", "Product news and tips"]]} />
        )}
        {tab === "Security" && <SecurityForm />}
        {tab === "Billing" && <BillingPanel />}
        {tab === "Privacy" && <PrivacyForm />}
      </div>
    </DashboardShell>
  );
}

function ProfileEditor() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState({});
  const [form, setForm] = useState({
    headline: user?.headline || "",
    city: user?.city || "",
    experience_level: user?.experience_level || "fresher",
    about: user?.about || "",
    skills: (user?.skills || []).join(", "),
    certifications: (user?.certifications || []).join("\n"),
    languages: (user?.languages || []).join(", "),
    links: (user?.links || []).join("\n"),
    experience: user?.experience?.length ? user.experience : [],
    education: user?.education?.length ? user.education : [],
    projects: user?.projects?.length ? user.projects : [],
  });

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const setRow = (list, i, k, v) => set(list, form[list].map((row, idx) => (idx === i ? { ...row, [k]: v } : row)));
  const addRow = (list, blank) => set(list, [...form[list], blank]);
  const removeRow = (list, i) => set(list, form[list].filter((_, idx) => idx !== i));

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    const links = splitList(form.links).map((l) => (/^https?:\/\//i.test(l) ? l : `https://${l}`));
    try {
      const res = await api.put("/me", {
        headline: form.headline.trim() || null,
        city: form.city.trim() || null,
        experience_level: form.experience_level,
        about: form.about.trim() || null,
        skills: splitList(form.skills),
        certifications: splitList(form.certifications),
        languages: splitList(form.languages),
        links,
        experience: form.experience.filter((x) => x.role?.trim() && x.company?.trim()),
        education: form.education.filter((x) => x.school?.trim()),
        projects: form.projects.filter((x) => x.title?.trim()).map((p) => ({ ...p, url: p.url ? (/^https?:\/\//i.test(p.url) ? p.url : `https://${p.url}`) : null })),
      });
      setUser(res.data);
      toast(`Profile saved — ${res.data.profile_completion?.percent ?? ""}% complete`);
    } catch (err) {
      setErrors(err.errors || {});
      toast(err.message, "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={save} className="space-y-6" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><Label htmlFor="headline">Headline</Label><Input id="headline" value={form.headline} onChange={(e) => set("headline", e.target.value)} placeholder="e.g. Frontend Developer" /></div>
        <div><Label htmlFor="city">City</Label><Input id="city" value={form.city} onChange={(e) => set("city", e.target.value)} placeholder="Bengaluru" /></div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="level">Experience level</Label>
          <Select id="level" value={form.experience_level} onChange={(e) => set("experience_level", e.target.value)}>
            <option value="fresher">Fresher / Student</option>
            <option value="experienced">Experienced Professional</option>
            <option value="freelancer">Freelancer / Gig Worker</option>
          </Select>
        </div>
        <div><Label htmlFor="langs">Languages</Label><Input id="langs" value={form.languages} onChange={(e) => set("languages", e.target.value)} placeholder="English (Fluent), Hindi (Native)" /></div>
      </div>
      <div><Label htmlFor="about">About</Label><Textarea id="about" rows={4} maxLength={3000} value={form.about} onChange={(e) => set("about", e.target.value)} placeholder="A short summary of who you are and what you're looking for" /></div>
      <div><Label htmlFor="skills">Skills <span className="font-normal text-texts">(comma separated)</span></Label><Input id="skills" value={form.skills} onChange={(e) => set("skills", e.target.value)} placeholder="React, TypeScript, Node.js" /></div>

      <ListEditor
        title="Experience"
        rows={form.experience}
        onAdd={() => addRow("experience", { role: "", company: "", period: "", desc: "" })}
        onRemove={(i) => removeRow("experience", i)}
        render={(row, i) => (
          <>
            <div className="grid gap-3 sm:grid-cols-3">
              <Input placeholder="Role" value={row.role} onChange={(e) => setRow("experience", i, "role", e.target.value)} error={errors[`experience.${i}.role`]?.[0]} />
              <Input placeholder="Company" value={row.company} onChange={(e) => setRow("experience", i, "company", e.target.value)} error={errors[`experience.${i}.company`]?.[0]} />
              <Input placeholder="2022 — Present" value={row.period || ""} onChange={(e) => setRow("experience", i, "period", e.target.value)} />
            </div>
            <Textarea rows={2} placeholder="What did you work on?" value={row.desc || ""} onChange={(e) => setRow("experience", i, "desc", e.target.value)} className="mt-3" />
          </>
        )}
      />

      <ListEditor
        title="Education"
        rows={form.education}
        onAdd={() => addRow("education", { school: "", degree: "", period: "" })}
        onRemove={(i) => removeRow("education", i)}
        render={(row, i) => (
          <div className="grid gap-3 sm:grid-cols-3">
            <Input placeholder="School / College" value={row.school} onChange={(e) => setRow("education", i, "school", e.target.value)} />
            <Input placeholder="Degree" value={row.degree || ""} onChange={(e) => setRow("education", i, "degree", e.target.value)} />
            <Input placeholder="2017 — 2021" value={row.period || ""} onChange={(e) => setRow("education", i, "period", e.target.value)} />
          </div>
        )}
      />

      <ListEditor
        title="Projects"
        rows={form.projects}
        onAdd={() => addRow("projects", { title: "", desc: "", url: "" })}
        onRemove={(i) => removeRow("projects", i)}
        render={(row, i) => (
          <div className="grid gap-3 sm:grid-cols-3">
            <Input placeholder="Project title" value={row.title} onChange={(e) => setRow("projects", i, "title", e.target.value)} />
            <Input placeholder="Short description" value={row.desc || ""} onChange={(e) => setRow("projects", i, "desc", e.target.value)} />
            <Input placeholder="github.com/you/project" value={row.url || ""} onChange={(e) => setRow("projects", i, "url", e.target.value)} error={errors[`projects.${i}.url`]?.[0]} />
          </div>
        )}
      />

      <div><Label htmlFor="certs">Certifications <span className="font-normal text-texts">(one per line)</span></Label><Textarea id="certs" rows={3} value={form.certifications} onChange={(e) => set("certifications", e.target.value)} placeholder="AWS Certified Cloud Practitioner (2024)" /></div>
      <div><Label htmlFor="links">Portfolio links <span className="font-normal text-texts">(one per line)</span></Label><Textarea id="links" rows={2} value={form.links} onChange={(e) => set("links", e.target.value)} placeholder="github.com/yourname" error={Object.keys(errors).find((k) => k.startsWith("links")) ? "Please enter valid URLs" : undefined} /></div>

      <Button type="submit" size="md" loading={busy}>Save Profile</Button>
    </form>
  );
}

function ListEditor({ title, rows, onAdd, onRemove, render }) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <Label>{title}</Label>
        <Button type="button" variant="ghost" size="sm" icon={Plus} onClick={onAdd}>Add</Button>
      </div>
      {rows.length === 0 && <p className="text-xs text-texts">Nothing added yet.</p>}
      <div className="space-y-3">
        {rows.map((row, i) => (
          <div key={i} className="relative rounded-xl border border-borderc p-3 pr-10">
            {render(row, i)}
            <button type="button" onClick={() => onRemove(i)} className="absolute right-3 top-3.5 text-texts hover:text-red-500" aria-label={`Remove ${title.toLowerCase()} entry`}>
              <Trash2 size={15} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
