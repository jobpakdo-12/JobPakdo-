import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CheckCircle2, XCircle, Download, Calendar, MessageSquare } from "lucide-react";
import DashboardShell from "../components/DashboardShell";
import { employerNav } from "./employerNav";
import DataTable from "../components/ui/DataTable";
import { Badge, Modal, Pagination, Chip } from "../components/ui/Misc";
import { Select, Label, Input, SearchInput } from "../components/ui/Form";
import PremiumBadge from "../components/ui/PremiumBadge";
import Button from "../components/ui/Button";
import { AsyncBlock, CardSkeletons } from "../components/ui/State";
import { useToast } from "../context/ToastContext";
import { useApi } from "../hooks/useApi";
import { useStartConversation } from "../hooks/useJobActions";
import { api } from "../lib/api";
import { APPLICATION_STATUSES, appStatusTone, toLocalInput } from "../lib/format";

export default function EmployerApplications() {
  const [params, setParams] = useSearchParams();
  const jobId = params.get("job_id") || "";
  const [status, setStatus] = useState("");
  const [draft, setDraft] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [interview, setInterview] = useState(null); // application row
  const [when, setWhen] = useState(toLocalInput());
  const [saving, setSaving] = useState(false);
  const { data, meta, loading, error, reload, setData } = useApi("/employer/applications", { status, job_id: jobId, q, page });
  const toast = useToast();
  const startConversation = useStartConversation();

  useEffect(() => {
    const t = setTimeout(() => { setQ(draft.trim()); setPage(1); }, 350);
    return () => clearTimeout(t);
  }, [draft]);

  const update = async (row, next, extra = {}) => {
    try {
      const res = await api.patch(`/employer/applications/${row.id}/status`, { status: next, ...extra });
      setData((rows) => rows.map((r) => (r.id === row.id ? res.data : r)));
      toast(res.message);
      return true;
    } catch (e) {
      toast(e.message, "error");
      return false;
    }
  };

  const scheduleInterview = async () => {
    setSaving(true);
    const ok = await update(interview, "interview", { interview_at: new Date(when).toISOString() });
    setSaving(false);
    if (ok) setInterview(null);
  };

  const onStatusChange = (row, next) => {
    if (next === row.status_key) return;
    if (next === "interview") {
      setWhen(toLocalInput(row.interview_at));
      setInterview(row);
      return;
    }
    update(row, next);
  };

  const download = async (row) => {
    try {
      await api.download(`/employer/applications/${row.id}/resume`, `${row.name}_resume`);
    } catch (e) {
      toast(e.message, "error");
    }
  };

  const jobTitle = jobId && data?.[0]?.job_id === Number(jobId) ? data[0].role : null;

  return (
    <DashboardShell nav={employerNav} title="Applications">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-sm text-texts">{meta?.total ?? "…"} applications</p>
          {jobId && <Chip onRemove={() => setParams({})}>{jobTitle ? `Job: ${jobTitle}` : "Filtered by job"}</Chip>}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="w-60"><SearchInput value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Search candidates" /></div>
          <Select className="w-44" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Filter by status">
            <option value="">All</option>
            {APPLICATION_STATUSES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
          </Select>
        </div>
      </div>

      <AsyncBlock loading={loading} error={error} onRetry={reload} hasData={!!data} skeleton={<CardSkeletons count={1} className="" itemClass="h-64" />}>
        <DataTable
          columns={[
            { key: "name", label: "Candidate", render: (r) => (
              <div>
                <Link to={`/profile/${r.candidate?.id}`} className="font-medium hover:text-primary">{r.name}</Link>{r.candidate?.is_premium && <PremiumBadge className="ml-1.5" />}
                <p className="text-xs text-texts">{r.candidate?.email}</p>
              </div>
            ) },
            { key: "role", label: "Applied For", render: (r) => <Link to={`/jobs/${r.job_id}`} className="hover:text-primary">{r.role}</Link> },
            { key: "date", label: "Date" },
            { key: "status", label: "Status", render: (r) => (
              <div className="flex items-center gap-2">
                <Badge tone={appStatusTone[r.status] || "neutral"}>{r.status}</Badge>
                <select
                  value={r.status_key}
                  onChange={(e) => onStatusChange(r, e.target.value)}
                  className="rounded-lg border border-borderc bg-white px-2 py-1 text-xs text-texts outline-none focus:border-primary"
                  aria-label={`Change status for ${r.name}`}
                >
                  {APPLICATION_STATUSES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
                </select>
                {r.status_key === "interview" && r.interview_label && <span className="text-[11px] text-texts">{r.interview_label}</span>}
              </div>
            ) },
          ]}
          rows={data || []}
          emptyLabel={status || q || jobId ? "No applications match this filter" : "No applications yet — share your job posts to attract candidates"}
          actions={(row) => (
            <div className="flex items-center gap-2.5">
              <button onClick={() => download(row)} disabled={!row.candidate?.has_resume} className="text-texts hover:text-primary disabled:opacity-30" aria-label="Download resume"><Download size={15} /></button>
              <button onClick={() => startConversation(row.candidate?.id)} className="text-texts hover:text-primary" aria-label="Message candidate"><MessageSquare size={15} /></button>
              <button onClick={() => onStatusChange(row, "interview")} className="text-texts hover:text-amber-600" aria-label="Schedule interview"><Calendar size={15} /></button>
              <button onClick={() => update(row, "shortlisted")} className="text-texts hover:text-emerald-600" aria-label="Shortlist"><CheckCircle2 size={15} /></button>
              <button onClick={() => update(row, "rejected")} className="text-texts hover:text-red-500" aria-label="Reject"><XCircle size={15} /></button>
            </div>
          )}
        />
        {meta?.total_pages > 1 && <div className="mt-6"><Pagination page={page} total={meta.total_pages} onChange={setPage} /></div>}
      </AsyncBlock>

      <Modal
        open={!!interview}
        onClose={() => setInterview(null)}
        title={`Schedule interview — ${interview?.name || ""}`}
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setInterview(null)}>Cancel</Button>
            <Button size="sm" onClick={scheduleInterview} loading={saving}>Schedule</Button>
          </>
        }
      >
        <Label htmlFor="when">Date & time</Label>
        <Input id="when" type="datetime-local" value={when} min={toLocalInput(new Date().toISOString())} onChange={(e) => setWhen(e.target.value)} />
        <p className="mt-2 text-xs text-texts">The candidate gets a notification and sees this in their Interview Reminders.</p>
      </Modal>
    </DashboardShell>
  );
}
