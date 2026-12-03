import React from "react";
import { Users, Building2, Briefcase, ShieldAlert, BarChart3, Check, X, CreditCard } from "lucide-react";
import { Link } from "react-router-dom";
import DashboardShell from "../components/DashboardShell";
import { adminNav as nav } from "./adminNav";
import { StatCard, Badge } from "../components/ui/Misc";
import { StatusBadge } from "../components/ui/DataTable";
import { AsyncBlock, CardSkeletons } from "../components/ui/State";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { useApi } from "../hooks/useApi";
import { api } from "../lib/api";
import { compact, inr, number } from "../lib/format";
import { BarChart, Bar, ResponsiveContainer, XAxis, YAxis, Tooltip as RTooltip } from "recharts";

export default function AdminDashboard() {
  const { data, loading, error, reload, setData } = useApi("/admin/dashboard");
  const toast = useToast();
  const { user } = useAuth();
  const s = data?.stats;

  const decide = async (item, action) => {
    try {
      const res = await api.patch(`/admin/moderation/${item.id}`, { action });
      setData((d) => ({ ...d, moderation_queue: d.moderation_queue.filter((m) => m.id !== item.id), stats: { ...d.stats, pending_reviews: Math.max(0, d.stats.pending_reviews - 1) } }));
      toast(res.message, action === "approve" ? "success" : "error");
    } catch (e) {
      toast(e.message, "error");
    }
  };

  return (
    <DashboardShell nav={nav} title="Admin Dashboard">
      {user?.role === "super_admin" && (
        <Link to="/super-admin/traffic" className="mb-5 inline-flex items-center gap-2 font-semibold text-primary hover:underline">
          <BarChart3 size={18} /> Traffic analytics
        </Link>
      )}
      <AsyncBlock loading={loading} error={error} onRetry={reload} hasData={!!data} skeleton={<CardSkeletons count={4} className="grid grid-cols-2 gap-4 lg:grid-cols-4" itemClass="h-28" />}>
        {data && (
          <>
            {(s.pending_plan_requests > 0 || s.pending_reviews > 0) && (
              <div className="mb-5 flex flex-wrap gap-3">
                {s.pending_plan_requests > 0 && (
                  <Link to="/admin/subscriptions" className="flex items-center gap-2 rounded-pill border border-amber-200 bg-amber-50 px-4 py-2 text-sm font-medium text-amber-700">
                    <CreditCard size={15} /> {s.pending_plan_requests} plan request{s.pending_plan_requests === 1 ? "" : "s"} awaiting activation
                  </Link>
                )}
                {s.pending_reviews > 0 && (
                  <Link to="/admin/moderation" className="flex items-center gap-2 rounded-pill border border-red-200 bg-red-50 px-4 py-2 text-sm font-medium text-red-700">
                    <ShieldAlert size={15} /> {s.pending_reviews} item{s.pending_reviews === 1 ? "" : "s"} in moderation queue
                  </Link>
                )}
              </div>
            )}

            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <StatCard label="Total Users" value={number(s.total_users)} delta={s.users_today ? `+${s.users_today} today` : undefined} icon={Users} />
              <StatCard label="Active Employers" value={number(s.active_employers)} delta={s.employers_today ? `+${s.employers_today} today` : undefined} icon={Building2} />
              <StatCard label="Live Job Posts" value={number(s.live_jobs)} delta={s.jobs_today ? `+${s.jobs_today} today` : undefined} icon={Briefcase} />
              <StatCard label="Revenue (MTD)" value={`₹${compact(s.revenue_mtd)}`} icon={BarChart3} />
            </div>

            <div className="mt-6 grid gap-5 lg:grid-cols-[1.3fr_1fr]">
              <div className="rounded-card border border-borderc bg-white p-5 shadow-softer">
                <h3 className="text-sm font-semibold text-textp">Subscription Revenue — Last 6 Months</h3>
                <div className="mt-4 h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.revenue_chart}>
                      <XAxis dataKey="m" tick={{ fontSize: 12, fill: "#475569" }} axisLine={false} tickLine={false} />
                      <YAxis width={48} tickFormatter={(v) => `₹${compact(v)}`} tick={{ fontSize: 12, fill: "#475569" }} axisLine={false} tickLine={false} />
                      <RTooltip contentStyle={{ borderRadius: 12, border: "1px solid #E2E8F0", fontSize: 13 }} formatter={(v) => [inr(v), "Revenue"]} />
                      <Bar dataKey="r" fill="#2563EB" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="rounded-card border border-borderc bg-white shadow-softer">
                <div className="flex items-center justify-between border-b border-borderc p-5">
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-textp">
                    <ShieldAlert size={16} className="text-accent" /> Moderation Queue
                  </h3>
                  <Link to="/admin/moderation" className="text-xs font-semibold text-primary">View all</Link>
                </div>
                {data.moderation_queue.length ? (
                  <div className="divide-y divide-borderc">
                    {data.moderation_queue.map((m) => (
                      <div key={m.id} className="px-5 py-3.5">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            {m.link ? <Link to={m.link} className="block truncate text-sm font-medium text-textp hover:text-primary">{m.title}</Link> : <p className="truncate text-sm font-medium text-textp">{m.title}</p>}
                            <p className="mt-0.5 text-xs text-texts">{m.type} · {m.by}</p>
                            <Badge tone={m.flag === "Routine review" ? "neutral" : "warning"} className="mt-1.5">{m.flag}</Badge>
                          </div>
                          <div className="flex shrink-0 gap-1.5">
                            <button onClick={() => decide(m, "approve")} className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 hover:bg-emerald-100" aria-label="Approve"><Check size={14} /></button>
                            <button onClick={() => decide(m, "reject")} className="flex h-7 w-7 items-center justify-center rounded-lg bg-red-50 text-red-500 hover:bg-red-100" aria-label="Reject"><X size={14} /></button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : <p className="p-5 text-sm text-texts">Queue is clear 🎉</p>}
              </div>
            </div>

            <div className="mt-6 rounded-card border border-borderc bg-white shadow-softer">
              <div className="flex items-center justify-between border-b border-borderc p-5">
                <h3 className="text-sm font-semibold text-textp">Recent Signups</h3>
                <Link to="/admin/users" className="text-xs font-semibold text-primary">Manage users</Link>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-borderc text-xs text-texts">
                      <th className="px-5 py-3 font-medium">Name</th>
                      <th className="px-5 py-3 font-medium">Email</th>
                      <th className="px-5 py-3 font-medium">Type</th>
                      <th className="px-5 py-3 font-medium">Joined</th>
                      <th className="px-5 py-3 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-borderc">
                    {data.recent_signups.map((u) => (
                      <tr key={u.id}>
                        <td className="whitespace-nowrap px-5 py-3.5 font-medium text-textp">{u.name}</td>
                        <td className="whitespace-nowrap px-5 py-3.5 text-texts">{u.email}</td>
                        <td className="whitespace-nowrap px-5 py-3.5 text-texts">{u.type}</td>
                        <td className="whitespace-nowrap px-5 py-3.5 text-texts">{u.joined}</td>
                        <td className="px-5 py-3.5"><StatusBadge status={u.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </AsyncBlock>
    </DashboardShell>
  );
}
