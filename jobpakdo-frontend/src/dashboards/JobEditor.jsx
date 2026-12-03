import React, { useEffect, useState } from "react";
import Button from "../components/ui/Button";
import { Modal, Pagination } from "../components/ui/Misc";
import { Label, Input, Select, Textarea, Checkbox } from "../components/ui/Form";
import { useToast } from "../context/ToastContext";
import { useApi } from "../hooks/useApi";
import { JOB_TYPES, splitList } from "../lib/format";
import { JOB_CATEGORIES } from "../data/static";

const EMPTY = {
  title: "", type: "Full-time", location: "", salary: "", experience: "", category: "IT", remote: false,
  description: "", skills: "", responsibilities: "", requirements: "", benefits: "",
};

const toForm = (j) => ({
  title: j.title, type: j.type, location: j.location, salary: j.salary === "Not disclosed" ? "" : (j.salary ?? ""),
  experience: j.experience === "Any" ? "" : (j.experience ?? ""), category: j.category ?? "", remote: !!j.remote,
  description: j.description, skills: (j.skills || []).join(", "),
  responsibilities: (j.responsibilities || []).join("\n"), requirements: (j.requirements || []).join("\n"), benefits: (j.benefits || []).join("\n"),
});

export default function JobEditor({ job, chooseCompany = false, onClose, onSave }) {
  const [form, setForm] = useState(() => job ? toForm(job) : EMPTY);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [companyId, setCompanyId] = useState("");
  const [companySearch, setCompanySearch] = useState("");
  const [companyQuery, setCompanyQuery] = useState("");
  const [companyPage, setCompanyPage] = useState(1);
  const toast = useToast();
  const { data: companies, meta: companyMeta, loading: searching, error: searchError, reload: retrySearch } =
    useApi(chooseCompany ? "/admin/employers" : null, { status: "active", q: companyQuery, page: companyPage }, { keepPrevious: false });

  useEffect(() => {
    const timer = setTimeout(() => setCompanyQuery(companySearch.trim()), 350);
    return () => clearTimeout(timer);
  }, [companySearch]);

  const submitJob = async (e) => {
    e?.preventDefault();
    if (saving) return;
    const errs = {};
    if (!form.title.trim()) errs.title = "Job title is required";
    if (!form.location.trim()) errs.location = "Location is required";
    if (form.description.trim().length < (job ? 1 : 30)) errs.description = job ? "Description is required" : "Add a description (at least 30 characters)";
    if (chooseCompany && !companyId) errs.company_id = "Choose an employer company";
    setErrors(errs);
    if (Object.keys(errs).length) return;

    const payload = {
      title: form.title.trim(),
      type: form.type,
      location: form.location.trim(),
      salary: form.salary.trim() || null,
      experience: form.experience.trim() || null,
      category: form.category || null,
      remote: form.remote,
      description: form.description.trim(),
      skills: splitList(form.skills),
      responsibilities: form.responsibilities.split("\n").map((x) => x.trim()).filter(Boolean),
      requirements: form.requirements.split("\n").map((x) => x.trim()).filter(Boolean),
      benefits: form.benefits.split("\n").map((x) => x.trim()).filter(Boolean),
    };

    if (chooseCompany) payload.company_id = Number(companyId);

    setSaving(true);
    try {
      await onSave(payload);
      onClose();
    } catch (err) {
      const fieldErrs = {};
      Object.keys(err.errors || {}).forEach((k) => { fieldErrs[k.split(".")[0]] = err.errors[k][0]; });
      setErrors(fieldErrs);
      toast(err.message, "error");
    } finally {
      setSaving(false);
    }
  };

  const f = (k) => ({ value: form[k], onChange: (e) => setForm({ ...form, [k]: e.target.value }) });

  return (
    <Modal
      open
      onClose={() => !saving && onClose()}
      size="lg"
      title={job ? "Edit Job" : "Post a New Job"}
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button size="sm" onClick={submitJob} loading={saving}>{job ? "Save Changes" : "Publish Job"}</Button>
        </>
      }
    >
      <form className="space-y-4" onSubmit={submitJob} noValidate>
        {chooseCompany && (
          <div className="space-y-2">
            <Label required htmlFor="job-company">Employer company</Label>
            <Input aria-label="Find an employer company" value={companySearch} onChange={(e) => { setCompanySearch(e.target.value); setCompanyId(""); setCompanyPage(1); }} placeholder="Search by company name" />
            <Select id="job-company" value={companyId} onChange={(e) => setCompanyId(e.target.value)} disabled={searching || !!searchError || companySearch.trim() !== companyQuery}>
              <option value="">{searching ? "Loading companies…" : "Choose a company"}</option>
              {companies?.map((company) => <option key={company.id} value={company.id}>{company.name} · {company.email}</option>)}
            </Select>
            {errors.company_id && <p className="text-sm text-red-600">{errors.company_id}</p>}
            {searchError && <button type="button" onClick={retrySearch} className="text-sm text-primary">Could not load companies. Retry</button>}
            {!searching && companies?.length === 0 && <p className="text-sm text-texts">No active employer companies match.</p>}
            {companyMeta?.total_pages > 1 && <Pagination page={companyPage} total={companyMeta.total_pages} onChange={(page) => { setCompanyPage(page); setCompanyId(""); }} />}
          </div>
        )}
        <div><Label required>Job title</Label><Input {...f("title")} placeholder="e.g. Senior Frontend Engineer" error={errors.title} /></div>
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <Label>Job type</Label>
            <Select {...f("type")}>{JOB_TYPES.map((t) => <option key={t}>{t}</option>)}</Select>
          </div>
          <div>
            <Label>Category</Label>
            <Select {...f("category")}>
              <option value="">Uncategorized</option>
              {[...new Set([...JOB_CATEGORIES, form.category])].filter(Boolean).map((category) => <option key={category}>{category}</option>)}
            </Select>
          </div>
          <div><Label required>Location</Label><Input {...f("location")} placeholder="Bengaluru" error={errors.location} /></div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div><Label>Salary range</Label><Input {...f("salary")} placeholder="₹10L – ₹15L or ₹25,000/mo" error={errors.salary} /></div>
          <div><Label>Experience</Label><Input {...f("experience")} placeholder="2-4 yrs, Fresher, Any" error={errors.experience} /></div>
        </div>
        <Checkbox label="Remote-friendly role" checked={form.remote} onChange={(v) => setForm({ ...form, remote: v })} />
        <div><Label required>Description</Label><Textarea rows={5} {...f("description")} placeholder="What will this person do? What makes the role exciting?" error={errors.description} /></div>
        <div><Label>Skills <span className="font-normal text-texts">(comma separated)</span></Label><Input {...f("skills")} placeholder="React, TypeScript, REST APIs" /></div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div><Label>Responsibilities <span className="font-normal text-texts">(one per line)</span></Label><Textarea rows={4} {...f("responsibilities")} /></div>
          <div><Label>Requirements <span className="font-normal text-texts">(one per line)</span></Label><Textarea rows={4} {...f("requirements")} /></div>
        </div>
        <div><Label>Benefits <span className="font-normal text-texts">(one per line)</span></Label><Textarea rows={3} {...f("benefits")} /></div>
      </form>
    </Modal>
  );
}
