import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Check, X, ShieldAlert } from "lucide-react";
import DashboardShell from "../components/DashboardShell";
import { adminNav } from "./adminNav";
import { Checkbox } from "../components/ui/Form";
import { Badge } from "../components/ui/Misc";
import Button from "../components/ui/Button";
import { AsyncBlock, CardSkeletons } from "../components/ui/State";
import { useToast } from "../context/ToastContext";
import { useApi } from "../hooks/useApi";
import { api } from "../lib/api";

export default function AdminModeration() {
  const { data, loading, error, reload, setData } = useApi("/admin/moderation");
  const [bulkBusy, setBulkBusy] = useState(false);
  const toast = useToast();
  const queue = data?.items || [];

  const decide = async (item, action) => {
    try {
      await api.patch(`/admin/moderation/${item.id}`, { action });
      // Every report on the same item is closed together.
      setData((d) => ({ ...d, items: d.items.filter((x) => !(x.type === item.type && x.target_id === item.target_id)) }));
      toast(action === "approve" ? "Content approved" : "Content rejected", action === "approve" ? "success" : "error");
    } catch (e) {
      toast(e.message, "error");
    }
  };

  const bulkApprove = async () => {
    setBulkBusy(true);
    try {
      const res = await api.post("/admin/moderation/bulk-approve");
      toast(res.message);
      reload();
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setBulkBusy(false);
    }
  };

  const setAutoApprove = async (v) => {
    setData((d) => ({ ...d, auto_approve: v }));
    try {
      await api.put("/admin/settings", { auto_approve: v });
      toast(v ? "New job posts will go live automatically" : "New job posts will wait for review", "info");
    } catch (e) {
      setData((d) => ({ ...d, auto_approve: !v }));
      toast(e.message, "error");
    }
  };

  return (
    <DashboardShell nav={adminNav} title="Post Moderation">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <ShieldAlert size={16} className="text-accent" />
          <p className="text-sm text-texts">{queue.length} items pending review</p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <Checkbox label="Auto-approve new job posts" checked={!!data?.auto_approve} onChange={setAutoApprove} />
          <Button variant="secondary" size="sm" onClick={bulkApprove} loading={bulkBusy} disabled={!queue.some((q) => q.flag === "Routine review")}>Bulk Approve Routine</Button>
        </div>
      </div>

      <AsyncBlock loading={loading} error={error} onRetry={reload} hasData={!!data} skeleton={<CardSkeletons count={3} className="space-y-3" itemClass="h-20" />}>
        {queue.length === 0 ? (
          <div className="rounded-card border border-dashed border-borderc bg-white/60 p-10 text-center text-sm text-texts">
            Queue is clear — no items awaiting review.
          </div>
        ) : (
          <div className="space-y-3">
            {queue.map((item) => (
              <div key={item.id} className="flex items-center justify-between gap-4 rounded-card border border-borderc bg-white p-4 shadow-softer">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="neutral">{item.type}</Badge>
                    <Badge tone={item.flag === "Routine review" ? "neutral" : "warning"}>{item.flag}</Badge>
                    <span className="text-xs text-texts">{item.reported}</span>
                  </div>
                  {item.link ? (
                    <Link to={item.link} target="_blank" className="mt-1.5 block truncate text-sm font-medium text-textp hover:text-primary">{item.title}</Link>
                  ) : (
                    <p className="mt-1.5 truncate text-sm font-medium text-textp">{item.title}</p>
                  )}
                  <p className="text-xs text-texts">by {item.by}</p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button onClick={() => decide(item, "approve")} className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 hover:bg-emerald-100" aria-label="Approve"><Check size={15} /></button>
                  <button onClick={() => decide(item, "reject")} className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-50 text-red-500 hover:bg-red-100" aria-label="Reject"><X size={15} /></button>
                </div>
              </div>
            ))}
          </div>
        )}
      </AsyncBlock>
    </DashboardShell>
  );
}
