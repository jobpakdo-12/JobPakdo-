import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Ban, CheckCircle2 } from "lucide-react";
import DashboardShell from "../components/DashboardShell";
import { adminNav } from "./adminNav";
import DataTable, { StatusBadge } from "../components/ui/DataTable";
import { SearchInput, Select } from "../components/ui/Form";
import { Pagination } from "../components/ui/Misc";
import { AsyncBlock, CardSkeletons } from "../components/ui/State";
import { useToast } from "../context/ToastContext";
import { useApi } from "../hooks/useApi";
import { api } from "../lib/api";

export default function AdminUsers() {
  const [draft, setDraft] = useState("");
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [feedbackLeads, setFeedbackLeads] = useState("");
  const [page, setPage] = useState(1);
  const { data, meta, loading, error, reload, setData } = useApi("/admin/users", { role: "seeker", q, status: feedbackLeads ? "" : status, feedback_leads: feedbackLeads, page });
  const toast = useToast();

  useEffect(() => {
    const t = setTimeout(() => { setQ(draft.trim()); setPage(1); }, 350);
    return () => clearTimeout(t);
  }, [draft]);

  const toggle = async (row) => {
    const next = !row.is_active;
    if (!next && !window.confirm(`Suspend ${row.name}? They will be signed out immediately.`)) return;
    try {
      const res = await api.patch(`/admin/users/${row.id}/status`, { is_active: next });
      setData((l) => l.map((x) => (x.id === row.id ? res.data : x)));
      toast(res.message, next ? "success" : "error");
    } catch (e) {
      toast(e.message, "error");
    }
  };

  return (
    <DashboardShell nav={adminNav} title="Users">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-texts">{meta?.total ?? "…"} {feedbackLeads ? "feedback leads" : "job seekers"}</p>
        <div className="flex flex-wrap gap-3">
          <Select className="w-48" value={feedbackLeads} onChange={(e) => { setFeedbackLeads(e.target.value); setPage(1); }} aria-label="Candidate list">
            <option value="">All job seekers</option>
            <option value="1">Feedback leads</option>
          </Select>
          {!feedbackLeads && <Select className="w-40" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Status">
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
          </Select>}
          <div className="w-72"><SearchInput value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Search name or email..." /></div>
        </div>
      </div>
      <AsyncBlock loading={loading} error={error} onRetry={reload} hasData={!!data} skeleton={<CardSkeletons count={1} className="" itemClass="h-72" />}>
        <DataTable
          columns={[
            { key: "name", label: "Name", render: (r) => <Link to={`/profile/${r.id}`} className="font-medium hover:text-primary">{r.name}</Link> },
            { key: "email", label: "Email" },
            { key: "phone", label: "Phone", render: (r) => r.phone || "—" },
            { key: "joined", label: "Joined" },
            { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
          ]}
          rows={data || []}
          emptyLabel="No users match your search"
          actions={(row) => (
            <button
              onClick={() => toggle(row)}
              className={`flex items-center gap-1.5 text-xs font-semibold ${row.is_active ? "text-red-500 hover:text-red-600" : "text-emerald-600 hover:text-emerald-700"}`}
            >
              {row.is_active ? <><Ban size={14} /> Suspend</> : <><CheckCircle2 size={14} /> Reactivate</>}
            </button>
          )}
        />
        {meta?.total_pages > 1 && <div className="mt-6"><Pagination page={page} total={meta.total_pages} onChange={setPage} /></div>}
      </AsyncBlock>
    </DashboardShell>
  );
}
