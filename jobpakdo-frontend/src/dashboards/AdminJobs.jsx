import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Star, Trash2, RotateCcw, Pencil, Plus, Eye, XCircle } from "lucide-react";
import Button from "../components/ui/Button";
import JobEditor from "./JobEditor";
import DashboardShell from "../components/DashboardShell";
import { adminNav } from "./adminNav";
import DataTable, { StatusBadge } from "../components/ui/DataTable";
import { Select, SearchInput } from "../components/ui/Form";
import { Modal, Pagination } from "../components/ui/Misc";
import { AsyncBlock, CardSkeletons } from "../components/ui/State";
import { useToast } from "../context/ToastContext";
import { useApi } from "../hooks/useApi";
import { api } from "../lib/api";

export default function AdminJobs({ superAdmin = false }) {
  const jobsPath = superAdmin ? "/super-admin/jobs" : "/admin/jobs";
  const [view, setView] = useState(null);
  const detail = useApi(view ? `${jobsPath}/${view.id}` : null, undefined, { keepPrevious: false });
  const [editor, setEditor] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [status, setStatus] = useState("");
  const [draft, setDraft] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const { data, meta, loading, error, reload, setData } = useApi(jobsPath, { status, q, page });
  const toast = useToast();

  useEffect(() => {
    const t = setTimeout(() => { setQ(draft.trim()); setPage(1); }, 350);
    return () => clearTimeout(t);
  }, [draft]);

  const act = async (row, path, tone = "success", confirmText) => {
    if (confirmText && !window.confirm(confirmText)) return;
    try {
      const res = await api.patch(`/admin/jobs/${row.id}/${path}`);
      setData((l) => l.map((j) => (j.id === row.id ? res.data : j)));
      toast(res.message, tone);
    } catch (e) {
      toast(e.message, "error");
    }
  };

  const saveJob = async (payload) => {
    const res = editor.job
      ? await api.put(`${jobsPath}/${editor.job.id}`, payload)
      : await api.post(jobsPath, payload);
    if (!editor.job && page !== 1) setPage(1);
    else reload();
    toast(res.message);
  };

  const deleteJob = async (row) => {
    if (deleting || !window.confirm(`Permanently delete "${row.title}" and all of its applications?`)) return;
    setDeleting(true);
    try {
      const res = await api.delete(`${jobsPath}/${row.id}`);
      if (data?.length === 1 && page > 1) setPage(page - 1);
      else reload();
      toast(res.message);
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <DashboardShell nav={adminNav} title={superAdmin ? "Super Admin Jobs" : "Jobs"}>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-texts">{meta?.total ?? "…"} job posts</p>
        <div className="flex flex-wrap gap-3">
          {superAdmin && <Button as={Link} to="/super-admin/activity" variant="secondary" size="md">User Activity</Button>}
          {superAdmin && <Button icon={Plus} size="md" onClick={() => setEditor({})}>Post a New Job</Button>}
          <Select className="w-44" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Status">
            <option value="">All</option>
            <option value="live">Live</option>
            <option value="pending">Pending review</option>
            <option value="paused">Paused</option>
            <option value="closed">Closed</option>
            <option value="removed">Removed</option>
          </Select>
          <div className="w-64"><SearchInput value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Search title or company" /></div>
        </div>
      </div>
      <AsyncBlock loading={loading} error={error} onRetry={reload} hasData={!!data} skeleton={<CardSkeletons count={1} className="" itemClass="h-72" />}>
        <DataTable
          columns={[
            { key: "title", label: "Job Title", render: (r) => superAdmin
              ? <button onClick={() => setView(r)} className="text-left font-medium hover:text-primary">{r.title}</button>
              : <Link to={`/jobs/${r.id}`} className="font-medium hover:text-primary">{r.title}</Link> },
            { key: "company", label: "Company" },
            { key: "type", label: "Type" },
            { key: "applicants", label: "Applicants" },
            { key: "posted_on", label: "Posted" },
            { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
          ]}
          rows={data || []}
          emptyLabel="No jobs match this filter"
          actions={(row) => (
            <div className="flex items-center gap-2.5">
              {superAdmin && (
                <>
                  <button onClick={() => setView(row)} className="text-texts hover:text-primary" aria-label="View job" title="View job"><Eye size={15} /></button>
                  <button onClick={() => setEditor({ job: row })} className="text-texts hover:text-primary" aria-label="Edit job" title="Edit job"><Pencil size={15} /></button>
                  <button onClick={() => deleteJob(row)} disabled={deleting} className="text-texts hover:text-red-500" aria-label="Permanently delete job" title="Permanently delete job"><Trash2 size={15} /></button>
                </>
              )}
              <button onClick={() => act(row, "feature")} className={row.featured ? "text-accent" : "text-texts hover:text-accent"} aria-label={row.featured ? "Unfeature" : "Feature"} title={row.featured ? "Unfeature" : "Feature"}>
                <Star size={15} fill={row.featured ? "currentColor" : "none"} />
              </button>
              {row.status_key === "removed" || row.moderation_status === "rejected" ? (
                <button onClick={() => act(row, "restore")} className="text-texts hover:text-emerald-600" aria-label="Restore job" title="Restore"><RotateCcw size={15} /></button>
              ) : (
                <button onClick={() => act(row, "remove", "error", `Remove "${row.title}" from JobPakdo?`)} className="text-texts hover:text-red-500" aria-label="Remove job" title="Remove"><XCircle size={15} /></button>
              )}
            </div>
          )}
        />
        {meta?.total_pages > 1 && <div className="mt-6"><Pagination page={page} total={meta.total_pages} onChange={setPage} /></div>}
      </AsyncBlock>
      {view && (
        <Modal open onClose={() => setView(null)} title={view.title} size="lg">
          <AsyncBlock loading={detail.loading} error={detail.error} onRetry={detail.reload} hasData={detail.data?.id === view.id} skeleton={<CardSkeletons count={1} itemClass="h-40" />}>
            {detail.data?.id === view.id && (
              <div className="space-y-4 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={detail.data.status} />
                  <span>{detail.data.company} · {detail.data.location} · {detail.data.type}{detail.data.remote && " · Remote"}</span>
                </div>
                <p>Salary {detail.data.salary} · Experience {detail.data.experience} · {detail.data.applicants} applications</p>
                <p className="whitespace-pre-wrap">{detail.data.description}</p>
                {["skills", "responsibilities", "requirements", "benefits"].map((field) => detail.data[field]?.length > 0 && (
                  <section key={field}>
                    <h4 className="font-semibold capitalize">{field}</h4>
                    <ul className="list-disc pl-5">{detail.data[field].map((item, index) => <li key={index}>{item}</li>)}</ul>
                  </section>
                ))}
              </div>
            )}
          </AsyncBlock>
        </Modal>
      )}
      {superAdmin && editor && <JobEditor job={editor.job} chooseCompany={!editor.job} onSave={saveJob} onClose={() => setEditor(null)} />}
    </DashboardShell>
  );
}
