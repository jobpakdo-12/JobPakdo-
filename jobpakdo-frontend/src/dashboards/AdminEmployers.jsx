import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ShieldCheck, Ban, RotateCcw } from "lucide-react";
import DashboardShell from "../components/DashboardShell";
import { adminNav } from "./adminNav";
import DataTable, { StatusBadge } from "../components/ui/DataTable";
import { SearchInput, Select } from "../components/ui/Form";
import { Pagination } from "../components/ui/Misc";
import { AsyncBlock, CardSkeletons } from "../components/ui/State";
import { useToast } from "../context/ToastContext";
import { useApi } from "../hooks/useApi";
import { api } from "../lib/api";

export default function AdminEmployers() {
  const [draft, setDraft] = useState("");
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const { data, meta, loading, error, reload, setData } = useApi("/admin/employers", { q, status, page });
  const toast = useToast();

  useEffect(() => {
    const t = setTimeout(() => { setQ(draft.trim()); setPage(1); }, 350);
    return () => clearTimeout(t);
  }, [draft]);

  const act = async (row, path, body, tone = "success") => {
    try {
      const res = await api.patch(`/admin/employers/${row.id}/${path}`, body);
      setData((l) => l.map((x) => (x.id === row.id ? res.data : x)));
      toast(res.message, tone);
    } catch (e) {
      toast(e.message, "error");
    }
  };

  const suspend = (row) => {
    if (!window.confirm(`Suspend ${row.name}? Their live jobs will be paused and they'll be signed out.`)) return;
    act(row, "suspend", { suspended: true }, "error");
  };

  return (
    <DashboardShell nav={adminNav} title="Employers">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-texts">{meta?.total ?? "…"} employers</p>
        <div className="flex flex-wrap gap-3">
          <Select className="w-44" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Status">
            <option value="">All</option>
            <option value="unverified">Under Review</option>
            <option value="verified">Verified</option>
            <option value="suspended">Suspended</option>
          </Select>
          <div className="w-72"><SearchInput value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Search employers..." /></div>
        </div>
      </div>
      <AsyncBlock loading={loading} error={error} onRetry={reload} hasData={!!data} skeleton={<CardSkeletons count={1} className="" itemClass="h-72" />}>
        <DataTable
          columns={[
            { key: "name", label: "Company", render: (r) => <Link to={`/companies/${r.id}`} className="font-medium hover:text-primary">{r.name}</Link> },
            { key: "email", label: "Contact", render: (r) => <div><p>{r.contact}</p><p className="text-xs text-texts">{r.email}</p></div> },
            { key: "industry", label: "Industry", render: (r) => r.industry || "—" },
            { key: "jobs", label: "Open Jobs" },
            { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
          ]}
          rows={data || []}
          emptyLabel="No employers match your search"
          actions={(row) => (
            <div className="flex items-center gap-3">
              {row.status === "Under Review" && (
                <button onClick={() => act(row, "verify", { verified: true })} className="flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:text-emerald-700"><ShieldCheck size={14} /> Verify</button>
              )}
              {row.status === "Verified" && (
                <button onClick={() => act(row, "verify", { verified: false }, "info")} className="text-xs font-semibold text-texts hover:text-textp">Unverify</button>
              )}
              {row.status !== "Suspended" ? (
                <button onClick={() => suspend(row)} className="flex items-center gap-1 text-xs font-semibold text-red-500 hover:text-red-600"><Ban size={14} /> Suspend</button>
              ) : (
                <button onClick={() => act(row, "suspend", { suspended: false })} className="flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:text-emerald-700"><RotateCcw size={14} /> Reactivate</button>
              )}
            </div>
          )}
        />
        {meta?.total_pages > 1 && <div className="mt-6"><Pagination page={page} total={meta.total_pages} onChange={setPage} /></div>}
      </AsyncBlock>
    </DashboardShell>
  );
}
