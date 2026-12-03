import React from "react";
import DashboardShell from "../components/DashboardShell";
import { adminNav } from "./adminNav";
import { StatCard } from "../components/ui/Misc";
import { AsyncBlock, CardSkeletons } from "../components/ui/State";
import { Users, Briefcase, FileText, Trophy } from "lucide-react";
import { LineChart, Line, ResponsiveContainer, XAxis, YAxis, Tooltip as RTooltip, CartesianGrid } from "recharts";
import { useApi } from "../hooks/useApi";
import { inr, number } from "../lib/format";

const pct = (a, b) => (b ? `${a >= b ? "+" : ""}${Math.round(((a - b) / b) * 100)}% MoM` : a ? `+${a} this month` : undefined);

export default function AdminReports() {
  const { data, loading, error, reload } = useApi("/admin/reports");
  const s = data?.stats;
  const maxPct = Math.max(1, ...(data?.top_categories || []).map((c) => c.percent));

  return (
    <DashboardShell nav={adminNav} title="Reports">
      <AsyncBlock loading={loading} error={error} onRetry={reload} hasData={!!data} skeleton={<CardSkeletons count={4} className="grid grid-cols-2 gap-4 lg:grid-cols-4" itemClass="h-28" />}>
        {data && (
          <>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <StatCard label="Total Users" value={number(s.total_users)} delta={pct(s.users_this_month, s.users_last_month)} icon={Users} />
              <StatCard label="Jobs Posted" value={number(s.jobs_posted)} delta={s.jobs_this_month ? `+${s.jobs_this_month} this month` : undefined} icon={Briefcase} />
              <StatCard label="Applications" value={number(s.applications)} delta={s.applications_this_month ? `+${s.applications_this_month} this month` : undefined} icon={FileText} />
              <StatCard label="Hires" value={number(s.hires)} icon={Trophy} />
            </div>

            <div className="mt-6 rounded-card border border-borderc bg-white p-5 shadow-softer">
              <h3 className="text-sm font-semibold text-textp">User Growth (6 Months)</h3>
              <div className="mt-4 h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data.user_growth}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="m" tick={{ fontSize: 12, fill: "#475569" }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#475569" }} axisLine={false} tickLine={false} />
                    <RTooltip contentStyle={{ borderRadius: 12, border: "1px solid #E2E8F0", fontSize: 13 }} formatter={(v) => [number(v), "Users"]} />
                    <Line type="monotone" dataKey="users" stroke="#2563EB" strokeWidth={2.5} dot={{ r: 4, fill: "#2563EB" }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="mt-6 grid gap-5 lg:grid-cols-2">
              <div className="rounded-card border border-borderc bg-white p-5 shadow-softer">
                <h3 className="text-sm font-semibold text-textp">Top Job Categories</h3>
                <div className="mt-4 space-y-3">
                  {data.top_categories.length ? data.top_categories.map((c) => (
                    <div key={c.name}>
                      <div className="flex justify-between text-xs text-texts"><span>{c.name}</span><span>{c.percent}%</span></div>
                      <div className="mt-1 h-2 rounded-pill bg-slate-100"><div className="h-2 rounded-pill bg-primary" style={{ width: `${(c.percent / maxPct) * 100}%` }} /></div>
                    </div>
                  )) : <p className="text-sm text-texts">No jobs posted yet.</p>}
                </div>
              </div>
              <div className="rounded-card border border-borderc bg-white p-5 shadow-softer">
                <h3 className="text-sm font-semibold text-textp">Revenue by Plan (all time)</h3>
                <div className="mt-4 space-y-3">
                  {data.revenue_by_source.length ? data.revenue_by_source.map((r) => (
                    <div key={r.source} className="flex items-center justify-between text-sm">
                      <span className="text-texts">{r.source}</span>
                      <span className="font-semibold text-textp">{inr(r.amount)}</span>
                    </div>
                  )) : <p className="text-sm text-texts">No paid subscriptions yet.</p>}
                </div>
              </div>
            </div>
          </>
        )}
      </AsyncBlock>
    </DashboardShell>
  );
}
