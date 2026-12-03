import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Eye, XCircle } from "lucide-react";
import DashboardShell from "../components/DashboardShell";
import { seekerNav } from "./seekerNav";
import DataTable from "../components/ui/DataTable";
import { Badge, Pagination } from "../components/ui/Misc";
import { Select } from "../components/ui/Form";
import { AsyncBlock, CardSkeletons } from "../components/ui/State";
import { useApi } from "../hooks/useApi";
import { useToast } from "../context/ToastContext";
import { api } from "../lib/api";
import { APPLICATION_STATUSES, appStatusTone } from "../lib/format";

export default function SeekerApplied() {
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const { data, meta, loading, error, reload, setData } = useApi("/seeker/applications", { status, page });
  const toast = useToast();

  const withdraw = async (row) => {
    if (!window.confirm(`Withdraw your application for ${row.role}?`)) return;
    try {
      const res = await api.delete(`/applications/${row.id}`);
      setData((l) => l.filter((x) => x.id !== row.id));
      toast(res.message, "info");
    } catch (e) {
      toast(e.message, "error");
    }
  };

  return (
    <DashboardShell nav={seekerNav} title="Applied Jobs">
      <div className="mb-5 flex items-center justify-between">
        <p className="text-sm text-texts">{meta?.total ?? "…"} applications</p>
        <Select className="w-48" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Filter by status">
          <option value="">All</option>
          {APPLICATION_STATUSES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
        </Select>
      </div>

      <AsyncBlock loading={loading} error={error} onRetry={reload} hasData={!!data} skeleton={<CardSkeletons count={1} className="" itemClass="h-64" />}>
        <DataTable
          columns={[
            { key: "role", label: "Job Title" },
            { key: "company", label: "Company" },
            { key: "date", label: "Applied On" },
            { key: "status", label: "Status", render: (r) => (
              <div>
                <Badge tone={appStatusTone[r.status] || "neutral"}>{r.status}</Badge>
                {r.interview_label && r.status_key === "interview" && <p className="mt-1 text-[11px] text-texts">{r.interview_label}</p>}
              </div>
            ) },
          ]}
          rows={data || []}
          emptyLabel={status ? "No applications in this category yet" : "You haven't applied to any jobs yet"}
          actions={(row) => (
            <div className="flex items-center gap-3">
              <Link to={`/jobs/${row.jobId}`} className="text-texts hover:text-primary" aria-label="View job"><Eye size={15} /></Link>
              {!["offer", "hired"].includes(row.status_key) && (
                <button onClick={() => withdraw(row)} className="text-texts hover:text-red-500" aria-label="Withdraw application"><XCircle size={15} /></button>
              )}
            </div>
          )}
        />
        {meta?.total_pages > 1 && <div className="mt-6"><Pagination page={page} total={meta.total_pages} onChange={setPage} /></div>}
      </AsyncBlock>
    </DashboardShell>
  );
}
