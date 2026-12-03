import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Plus, Pencil, XCircle, Eye, Pause, Play, Trash2, Users } from "lucide-react";
import DashboardShell from "../components/DashboardShell";
import { employerNav } from "./employerNav";
import DataTable, { StatusBadge } from "../components/ui/DataTable";
import Button from "../components/ui/Button";
import { Pagination } from "../components/ui/Misc";
import { Select } from "../components/ui/Form";
import { AsyncBlock, CardSkeletons } from "../components/ui/State";
import { useToast } from "../context/ToastContext";
import { useApi } from "../hooks/useApi";
import { api } from "../lib/api";
import JobEditor from "./JobEditor";

export default function EmployerJobs() {
  const [params, setParams] = useSearchParams();
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const { data, meta, loading, error, reload, setData } = useApi("/employer/jobs", { status, page });
  const [modal, setModal] = useState(null); // { mode: "create" | "edit", job? }
  const toast = useToast();

  useEffect(() => {
    if (params.get("new")) {
      openCreate();
      setParams({}, { replace: true });
    }
  }, [params]); // eslint-disable-line react-hooks/exhaustive-deps

  function openCreate() {
    setModal({ mode: "create" });
  }

  const openEdit = (job) => {
    setModal({ mode: "edit", job });
  };

  const replaceRow = (job) => setData((rows) => (rows || []).map((r) => (r.id === job.id ? job : r)));

  const setJobStatus = async (row, next) => {
    try {
      const res = await api.patch(`/jobs/${row.id}/status`, { status: next });
      replaceRow(res.data);
      toast(next === "closed" ? "Job closed" : next === "paused" ? "Job paused" : "Job is live again", next === "closed" ? "info" : "success");
    } catch (e) {
      toast(e.message, "error");
    }
  };

  const remove = async (row) => {
    if (!window.confirm(`Delete "${row.title}"? Applications for this job will be deleted too.`)) return;
    try {
      await api.delete(`/jobs/${row.id}`);
      setData((rows) => rows.filter((r) => r.id !== row.id));
      toast("Job deleted", "info");
    } catch (e) {
      toast(e.message, "error");
    }
  };

  const saveJob = async (payload) => {
    if (modal.mode === "create") {
      const res = await api.post("/jobs", payload);
      setData((rows) => [res.data, ...(rows || [])]);
      toast(res.message);
    } else {
      const res = await api.put(`/jobs/${modal.job.id}`, payload);
      replaceRow(res.data);
      toast(res.message);
    }
  };

  return (
    <DashboardShell nav={employerNav} title="Job Posts">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <p className="text-sm text-texts">{meta?.total ?? "…"} job posts</p>
          <Select className="w-40" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Filter by status">
            <option value="">All statuses</option>
            <option value="live">Live</option>
            <option value="paused">Paused</option>
            <option value="closed">Closed</option>
            <option value="removed">Removed</option>
          </Select>
        </div>
        <Button icon={Plus} size="md" onClick={openCreate}>Post a New Job</Button>
      </div>

      <AsyncBlock loading={loading} error={error} onRetry={reload} hasData={!!data} skeleton={<CardSkeletons count={1} className="" itemClass="h-64" />}>
        <DataTable
          columns={[
            { key: "title", label: "Job Title", render: (r) => <Link to={`/jobs/${r.id}`} className="font-medium hover:text-primary">{r.title}</Link> },
            { key: "type", label: "Type" },
            { key: "applicants", label: "Applicants", render: (r) => (
              <Link to={`/employer/applications?job_id=${r.id}`} className="inline-flex items-center gap-1 hover:text-primary"><Users size={13} /> {r.applicants}</Link>
            ) },
            { key: "posted_on", label: "Posted" },
            { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
          ]}
          rows={data || []}
          emptyLabel="You haven't posted any jobs yet"
          actions={(row) => (
            <div className="flex items-center gap-2.5">
              <Link to={`/jobs/${row.id}`} className="text-texts hover:text-primary" aria-label="View"><Eye size={15} /></Link>
              {row.status_key !== "removed" && (
                <button onClick={() => openEdit(row)} className="text-texts hover:text-primary" aria-label="Edit"><Pencil size={15} /></button>
              )}
              {row.status_key === "live" && <button onClick={() => setJobStatus(row, "paused")} className="text-texts hover:text-amber-600" aria-label="Pause"><Pause size={15} /></button>}
              {["paused", "closed"].includes(row.status_key) && <button onClick={() => setJobStatus(row, "live")} className="text-texts hover:text-emerald-600" aria-label="Make live"><Play size={15} /></button>}
              {["live", "paused"].includes(row.status_key) && <button onClick={() => setJobStatus(row, "closed")} className="text-texts hover:text-red-500" aria-label="Close job"><XCircle size={15} /></button>}
              <button onClick={() => remove(row)} className="text-texts hover:text-red-500" aria-label="Delete"><Trash2 size={15} /></button>
            </div>
          )}
        />
        {meta?.total_pages > 1 && <div className="mt-6"><Pagination page={page} total={meta.total_pages} onChange={setPage} /></div>}
      </AsyncBlock>

      {modal && <JobEditor job={modal.job} onSave={saveJob} onClose={() => setModal(null)} />}
    </DashboardShell>
  );
}
