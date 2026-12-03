import React, { useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, XCircle, Users, CreditCard, TrendingUp, Clock, FileText } from "lucide-react";
import DashboardShell from "../components/DashboardShell";
import { adminNav } from "./adminNav";
import DataTable, { StatusBadge } from "../components/ui/DataTable";
import { StatCard, Pagination } from "../components/ui/Misc";
import { Select } from "../components/ui/Form";
import { AsyncBlock, CardSkeletons } from "../components/ui/State";
import { useToast } from "../context/ToastContext";
import { useApi } from "../hooks/useApi";
import { api } from "../lib/api";
import { compact, number } from "../lib/format";

export default function AdminSubscriptions() {
  const [plan, setPlan] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const { data, meta, loading, error, reload } = useApi("/admin/subscriptions", { plan, status, page });
  const toast = useToast();
  const st = meta?.stats;

  const act = async (row, action) => {
    const msg = action === "activate"
      ? `Activate ${row.plan} for ${row.user}? Confirm payment has been received.`
      : `Cancel ${row.user}'s ${row.plan} subscription?`;
    if (!window.confirm(msg)) return;
    try {
      const res = await api.patch(`/admin/subscriptions/${row.id}`, { action });
      toast(res.message, action === "activate" ? "success" : "info");
      reload();
    } catch (e) {
      toast(e.message, "error");
    }
  };

  return (
    <DashboardShell nav={adminNav} title="Subscriptions">
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Active Subscribers" value={st ? number(st.active) : "…"} icon={Users} />
        <StatCard label="MRR" value={st ? `₹${compact(st.mrr)}` : "…"} icon={CreditCard} />
        <StatCard label="Pending Requests" value={st ? st.pending : "…"} icon={Clock} />
        <StatCard label="Renewal Rate" value={st ? (st.renewal_rate === null ? "—" : `${st.renewal_rate}%`) : "…"} icon={TrendingUp} />
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-texts">{meta?.total ?? "…"} subscriptions · online payments activate automatically; manual requests need your approval</p>
        <div className="flex gap-3">
          <Select className="w-40" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Status">
            <option value="">All statuses</option>
            <option value="pending">Pending</option>
            <option value="active">Active</option>
            <option value="expired">Expired</option>
            <option value="cancelled">Cancelled</option>
          </Select>
          <Select className="w-40" value={plan} onChange={(e) => { setPlan(e.target.value); setPage(1); }} aria-label="Plan">
            <option value="">All Plans</option>
            <option value="premium">Premium</option>
            <option value="employer">Employer</option>
          </Select>
        </div>
      </div>

      <AsyncBlock loading={loading} error={error} onRetry={reload} hasData={!!data} skeleton={<CardSkeletons count={1} className="" itemClass="h-72" />}>
        <DataTable
          columns={[
            { key: "user", label: "User / Company", render: (r) => <div><p className="font-medium">{r.user}</p><p className="text-xs text-texts">{r.email}</p></div> },
            { key: "plan", label: "Plan" },
            { key: "amount", label: "Amount" },
            { key: "gateway", label: "Payment", render: (r) => <span title={r.payment_ref || ""}>{r.gateway}</span> },
            { key: "requested", label: "Requested" },
            { key: "expiry", label: "Expires" },
            { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
          ]}
          rows={data || []}
          emptyLabel="No subscriptions yet"
          actions={(row) => (
            <div className="flex items-center gap-3">
              {["active", "expired"].includes(row.status_key) && (
                <Link to={`/invoice/${row.id}`} className="text-texts hover:text-primary" aria-label="View invoice"><FileText size={15} /></Link>
              )}
              {row.status_key === "pending" && (
                <button onClick={() => act(row, "activate")} className="flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:text-emerald-700"><CheckCircle2 size={14} /> Activate</button>
              )}
              {["pending", "active"].includes(row.status_key) && (
                <button onClick={() => act(row, "cancel")} className="flex items-center gap-1 text-xs font-semibold text-red-500 hover:text-red-600"><XCircle size={14} /> Cancel</button>
              )}
            </div>
          )}
        />
        {meta?.total_pages > 1 && <div className="mt-6"><Pagination page={page} total={meta.total_pages} onChange={setPage} /></div>}
      </AsyncBlock>
    </DashboardShell>
  );
}
