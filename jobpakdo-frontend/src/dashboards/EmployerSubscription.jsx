import React, { useState } from "react";
import { Link } from "react-router-dom";
import { FileText } from "lucide-react";
import { Clock, CreditCard } from "lucide-react";
import DashboardShell from "../components/DashboardShell";
import { employerNav } from "./employerNav";
import { Badge, EmptyState } from "../components/ui/Misc";
import { StatusBadge } from "../components/ui/DataTable";
import Button from "../components/ui/Button";
import { AsyncBlock, CardSkeletons } from "../components/ui/State";
import { useToast } from "../context/ToastContext";
import { useAuth } from "../context/AuthContext";
import { useApi } from "../hooks/useApi";
import { api } from "../lib/api";
import { inr } from "../lib/format";

export default function EmployerSubscription() {
  const { data, loading, error, reload } = useApi("/subscription");
  const [cancelling, setCancelling] = useState(false);
  const toast = useToast();
  const { refreshUser } = useAuth();
  const active = data?.active;
  const pending = data?.pending;

  const cancel = async () => {
    if (!window.confirm(pending && !active ? "Withdraw your plan request?" : "Cancel your subscription? Your plan benefits end immediately.")) return;
    setCancelling(true);
    try {
      const res = await api.post("/subscription/cancel");
      toast(res.message, "info");
      reload();
      refreshUser();
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setCancelling(false);
    }
  };

  return (
    <DashboardShell nav={employerNav} title="Subscription">
      <AsyncBlock loading={loading} error={error} onRetry={reload} hasData={!!data} skeleton={<CardSkeletons count={2} className="grid gap-6 lg:grid-cols-[1fr_320px]" itemClass="h-56" />}>
        {data && (
          <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
            <div className="rounded-card border border-borderc bg-white shadow-softer">
              <div className="border-b border-borderc p-5">
                <h3 className="text-sm font-semibold text-textp">Billing History</h3>
              </div>
              {data.invoices.length ? (
                <div className="divide-y divide-borderc">
                  {data.invoices.map((inv) => (
                    <div key={inv.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                      <div>
                        <p className="text-sm font-medium text-textp">{inv.invoice_no}</p>
                        <p className="text-xs text-texts">{inv.plan} · {inv.billing_cycle} · {inv.date}</p>
                      </div>
                      <div className="flex items-center gap-4">
                        <p className="text-sm font-medium text-textp">{inr(inv.amount)}</p>
                        <StatusBadge status={inv.status} />
                        {inv.has_invoice && <Link to={`/invoice/${inv.id}`} className="text-texts hover:text-primary" aria-label="View invoice"><FileText size={15} /></Link>}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-5"><EmptyState icon={CreditCard} title="No billing history yet" description="Your plan requests and renewals will appear here." /></div>
              )}
            </div>

            <div className="h-fit rounded-card border border-primary bg-gradient-to-br from-primary-50 to-white p-5">
              <Badge tone="primary">Current Plan</Badge>
              {active ? (
                <>
                  <h3 className="mt-3 text-lg font-semibold text-textp">{active.plan} Plan</h3>
                  <p className="mt-1 text-2xl font-bold text-textp">{inr(active.amount)}<span className="text-sm font-medium text-texts">/{active.billing_cycle === "yearly" ? "year" : "month"}</span></p>
                  <p className="mt-2 text-xs text-texts">Active until {active.ends_at}</p>
                </>
              ) : (
                <>
                  <h3 className="mt-3 text-lg font-semibold text-textp">Free</h3>
                  <p className="mt-1 text-xs text-texts">Limited live job posts. Upgrade for unlimited postings, featured listings and candidate search.</p>
                </>
              )}
              {pending && (
                <p className="mt-3 flex items-center gap-1.5 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-700">
                  <Clock size={13} /> {pending.plan} ({pending.billing_cycle}) request pending — our team will contact you.
                </p>
              )}
              <Button as={Link} to="/pricing" size="sm" fullWidth className="mt-5">{active ? "Change Plan" : "Upgrade"}</Button>
              {(active || pending) && (
                <button onClick={cancel} disabled={cancelling} className="mt-3 w-full text-center text-xs font-medium text-texts hover:text-red-500 disabled:opacity-50">
                  {active ? "Cancel Subscription" : "Withdraw Request"}
                </button>
              )}
            </div>
          </div>
        )}
      </AsyncBlock>
    </DashboardShell>
  );
}
