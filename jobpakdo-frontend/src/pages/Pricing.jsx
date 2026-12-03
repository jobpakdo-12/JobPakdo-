import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check, X, Clock } from "lucide-react";
import Button from "../components/ui/Button";
import { CardSkeletons, ErrorState } from "../components/ui/State";
import { Modal } from "../components/ui/Misc";
import { useApi } from "../hooks/useApi";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { api } from "../lib/api";
import { dashboardPathFor, inr } from "../lib/format";
import { useSite } from "../context/SiteContext";
import { loadScript } from "../lib/consent";
import { useSeo } from "../hooks/useSeo";

export default function Pricing() {
  const [yearly, setYearly] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const [busy, setBusy] = useState(false);
  const { data: plans, loading, error, reload } = useApi("/plans");
  const { user, refreshUser } = useAuth();
  const sub = useApi(user ? "/subscription" : null);
  const navigate = useNavigate();
  const toast = useToast();
  const { settings } = useSite();
  const payOnline = !!settings.payments_enabled;
  useSeo({ title: "Pricing", description: "Free for job seekers. Premium unlocks early access to new jobs, advanced filters, priority job alerts and a Premium badge. Employer plans for unlimited job posts." });

  const activeSlug = sub.data?.active?.plan_slug;
  const pendingSlug = sub.data?.pending?.plan_slug;

  const choose = (plan) => {
    if (!user) {
      navigate(`/register`);
      return;
    }
    if (plan.price_monthly === 0) {
      navigate(dashboardPathFor(user.role));
      return;
    }
    const audience = user.role === "employer" ? "employer" : "seeker";
    if (plan.audience !== audience) {
      toast(`The ${plan.name} plan is for ${plan.audience === "employer" ? "employer" : "job seeker"} accounts.`, "info");
      return;
    }
    setConfirm(plan);
  };

  // Online payment through Razorpay Checkout; the plan activates as soon as the payment is verified.
  const payNow = async () => {
    setBusy(true);
    try {
      await loadScript("https://checkout.razorpay.com/v1/checkout.js");
      const res = await api.post("/subscription/checkout", { plan: confirm.slug, billing_cycle: yearly ? "yearly" : "monthly" });
      const o = res.data;
      const rzp = new window.Razorpay({
        key: o.key_id,
        order_id: o.order_id,
        amount: o.amount,
        currency: o.currency,
        name: o.name,
        description: o.description,
        prefill: o.prefill,
        theme: { color: "#2563EB" },
        handler: async (payment) => {
          try {
            const v = await api.post("/subscription/verify", payment);
            toast(v.message);
            setConfirm(null);
            sub.reload();
            refreshUser();
            navigate(`/invoice/${v.data.id}`);
          } catch (e) {
            toast(e.message, "error");
          }
        },
        modal: { ondismiss: () => setBusy(false) },
      });
      rzp.on("payment.failed", (r) => toast(r.error?.description || "Payment failed. No money was taken.", "error"));
      rzp.open();
    } catch (e) {
      toast(e.message || "Could not open the payment window. Please try again.", "error");
      setBusy(false);
    }
  };

  const requestPlan = async () => {
    setBusy(true);
    try {
      const res = await api.post("/subscription/request", { plan: confirm.slug, billing_cycle: yearly ? "yearly" : "monthly" });
      toast(res.message);
      setConfirm(null);
      sub.reload();
      refreshUser();
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setBusy(false);
    }
  };

  const priceFor = (p) => (yearly ? p.price_yearly : p.price_monthly);
  const buttonLabel = (p) => {
    if (activeSlug === p.slug) return "Current Plan";
    if (pendingSlug === p.slug) return "Request Pending";
    if (payOnline && p.price_monthly > 0) return activeSlug ? `Switch to ${p.name}` : `Get ${p.name}`;
    if (p.price_monthly === 0) return user ? "Go to Dashboard" : "Get Started";
    return `Choose ${p.name}`;
  };

  return (
    <div className="container-app py-14">
      <div className="mx-auto max-w-xl text-center">
        <h1 className="text-h2m font-semibold text-textp md:text-h2">Simple, transparent pricing</h1>
        <p className="mt-3 text-[15px] text-texts">Choose the plan that fits where you are in your career journey.</p>
        <div className="mt-6 inline-flex items-center gap-3 rounded-pill bg-slate-100 p-1">
          <button onClick={() => setYearly(false)} className={`rounded-pill px-4 py-1.5 text-sm font-semibold ${!yearly ? "bg-white text-primary shadow-softer" : "text-texts"}`}>Monthly</button>
          <button onClick={() => setYearly(true)} className={`rounded-pill px-4 py-1.5 text-sm font-semibold ${yearly ? "bg-white text-primary shadow-softer" : "text-texts"}`}>Yearly · Save 20%</button>
        </div>
      </div>

      <div className="mt-12">
        {loading && !plans ? (
          <CardSkeletons count={3} className="grid gap-6 lg:grid-cols-3" itemClass="h-[460px]" />
        ) : error ? (
          <ErrorState error={error} onRetry={reload} />
        ) : (
          <div className="grid gap-6 lg:grid-cols-3">
            {plans.map((p) => (
              <div
                key={p.slug}
                className={`flex flex-col rounded-card border p-7 ${p.highlight ? "border-primary bg-white shadow-lift lg:-translate-y-3" : "border-borderc bg-white shadow-softer"}`}
              >
                <div className="h-6">{p.highlight && <span className="inline-block rounded-pill bg-accent/10 px-3 py-1 text-xs font-semibold text-accent">Most Popular</span>}</div>
                <h3 className="mt-3 text-lg font-semibold text-textp">{p.name}</h3>
                <p className="text-xs text-texts">{p.audience === "employer" ? "For recruiters & companies" : "For job seekers"}</p>
                <p className="mt-2">
                  <span className="text-4xl font-extrabold text-textp">{inr(priceFor(p))}</span>
                  <span className="text-sm text-texts"> {p.price_monthly === 0 ? "forever" : yearly ? "/year" : "/month"}</span>
                </p>
                <Button
                  variant={p.highlight ? "primary" : "secondary"}
                  size="md"
                  fullWidth
                  className="mt-6"
                  icon={pendingSlug === p.slug ? Clock : undefined}
                  disabled={activeSlug === p.slug || pendingSlug === p.slug}
                  onClick={() => choose(p)}
                >
                  {buttonLabel(p)}
                </Button>
                <ul className="mt-7 space-y-3">
                  {(p.features || []).map(([f, included]) => (
                    <li key={f} className={`flex items-start gap-2.5 text-sm ${included ? "text-textp" : "text-slate-400"}`}>
                      {included ? <Check size={16} className="mt-0.5 shrink-0 text-emerald-500" /> : <X size={16} className="mt-0.5 shrink-0 text-slate-300" />}
                      {f}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal
        open={!!confirm}
        onClose={() => setConfirm(null)}
        title={`Upgrade to ${confirm?.name}`}
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setConfirm(null)}>Cancel</Button>
            {payOnline
              ? <Button size="sm" onClick={payNow} loading={busy}>Pay {confirm ? inr(priceFor(confirm)) : ""}</Button>
              : <Button size="sm" onClick={requestPlan} loading={busy}>Send Request</Button>}
          </>
        }
      >
        {confirm && (
          <div className="space-y-3 text-sm text-texts">
            <p>
              You're requesting the <strong className="text-textp">{confirm.name}</strong> plan at{" "}
              <strong className="text-textp">{inr(priceFor(confirm))}{yearly ? "/year" : "/month"}</strong>.
            </p>
            {payOnline ? (
              <p>You'll pay securely through Razorpay (UPI, cards, net banking or wallets). Your plan activates immediately and a GST invoice is created for you.</p>
            ) : (
              <p>Our team will contact you at <strong className="text-textp">{user?.email}</strong> to complete payment, and your plan will be activated right after.</p>
            )}
            <p className="text-xs">Price includes GST. Plans don't renew automatically.</p>
          </div>
        )}
      </Modal>
    </div>
  );
}
