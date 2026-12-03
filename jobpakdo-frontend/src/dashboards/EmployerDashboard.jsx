import React from "react";
import { Briefcase, Users, Search, Plus, ArrowRight, Calendar, ShieldAlert } from "lucide-react";
import { Link } from "react-router-dom";
import DashboardShell from "../components/DashboardShell";
import { employerNav as nav } from "./employerNav";
import { StatCard, Badge } from "../components/ui/Misc";
import { AsyncBlock, CardSkeletons } from "../components/ui/State";
import { StatusBadge } from "../components/ui/DataTable";
import Button from "../components/ui/Button";
import { AreaChart, Area, ResponsiveContainer, XAxis, YAxis, Tooltip as RTooltip } from "recharts";
import { useApi } from "../hooks/useApi";
import { appStatusTone, number } from "../lib/format";

export default function EmployerDashboard() {
  const { data, loading, error, reload } = useApi("/employer/dashboard");
  const s = data?.stats;

  return (
    <DashboardShell nav={nav} title="Employer Dashboard">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-texts">Welcome back — here's how your hiring is going.</p>
        <Button as={Link} to="/employer/jobs?new=1" icon={Plus} size="md">Post a New Job</Button>
      </div>

      <AsyncBlock loading={loading} error={error} onRetry={reload} hasData={!!data} skeleton={<CardSkeletons count={4} className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4" itemClass="h-28" />}>
        {data && (
          <>
            {data.company && !data.company.verified && (
              <div className="mt-6 flex items-start gap-3 rounded-card border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                <ShieldAlert size={18} className="mt-0.5 shrink-0" />
                <p>Your company isn't verified yet. Complete your <Link to="/employer/company" className="font-semibold underline">company profile</Link> — our team reviews new employers to keep JobPakdo trustworthy.</p>
              </div>
            )}

            <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
              <StatCard label="Active Jobs" value={s.active_jobs} delta={s.new_jobs_this_month ? `+${s.new_jobs_this_month} this month` : undefined} icon={Briefcase} />
              <StatCard label="Total Applications" value={number(s.total_applications)} delta={s.applications_this_week ? `+${s.applications_this_week} this week` : undefined} icon={Users} />
              <StatCard label="Interviews Scheduled" value={s.interviews_scheduled} delta={s.interviews_today ? `${s.interviews_today} today` : undefined} icon={Calendar} />
              <StatCard label="Followers" value={number(s.followers)} icon={Search} />
            </div>

            <div className="mt-6 grid gap-5 lg:grid-cols-[1.4fr_1fr]">
              <div className="rounded-card border border-borderc bg-white p-5 shadow-softer">
                <h3 className="text-sm font-semibold text-textp">Applications — Last 7 Days</h3>
                <div className="mt-4 h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data.chart}>
                      <defs>
                        <linearGradient id="appsGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#2563EB" stopOpacity={0.25} />
                          <stop offset="100%" stopColor="#2563EB" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="day" tick={{ fontSize: 12, fill: "#475569" }} axisLine={false} tickLine={false} />
                      <YAxis allowDecimals={false} width={28} tick={{ fontSize: 12, fill: "#475569" }} axisLine={false} tickLine={false} />
                      <RTooltip contentStyle={{ borderRadius: 12, border: "1px solid #E2E8F0", fontSize: 13 }} formatter={(v) => [v, "Applications"]} />
                      <Area type="monotone" dataKey="apps" stroke="#2563EB" strokeWidth={2.5} fill="url(#appsGrad)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="rounded-card border border-borderc bg-white p-5 shadow-softer">
                <h3 className="text-sm font-semibold text-textp">Upcoming Interviews</h3>
                <div className="mt-4 space-y-4">
                  {data.upcoming_interviews.length ? data.upcoming_interviews.map((i) => (
                    <div key={i.id} className="flex items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-50 text-xs font-bold text-primary">
                        {(i.name || "?").split(" ").map((n) => n[0]).join("").slice(0, 2)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-textp">{i.name}</p>
                        <p className="truncate text-xs text-texts">{i.role}</p>
                      </div>
                      <p className="shrink-0 text-xs text-texts">{i.time}</p>
                    </div>
                  )) : <p className="text-sm text-texts">No interviews scheduled. Move a candidate to "Interview" from Applications.</p>}
                </div>
              </div>
            </div>

            <div className="mt-6 grid gap-5 lg:grid-cols-2">
              <div className="rounded-card border border-borderc bg-white shadow-softer">
                <div className="flex items-center justify-between border-b border-borderc p-5">
                  <h3 className="text-sm font-semibold text-textp">Recent Applicants</h3>
                  <Link to="/employer/applications" className="flex items-center gap-1 text-xs font-semibold text-primary">View all <ArrowRight size={13} /></Link>
                </div>
                {data.recent_applicants.length ? (
                  <div className="divide-y divide-borderc">
                    {data.recent_applicants.map((a) => (
                      <div key={a.id} className="flex items-center justify-between px-5 py-3.5">
                        <div className="min-w-0">
                          <Link to={`/profile/${a.candidate?.id}`} className="truncate text-sm font-medium text-textp hover:text-primary">{a.name}</Link>
                          <p className="truncate text-xs text-texts">{a.role} · {a.date}</p>
                        </div>
                        <Badge tone={appStatusTone[a.status] || "neutral"}>{a.status}</Badge>
                      </div>
                    ))}
                  </div>
                ) : <p className="p-5 text-sm text-texts">No applications yet.</p>}
              </div>

              <div className="rounded-card border border-borderc bg-white shadow-softer">
                <div className="flex items-center justify-between border-b border-borderc p-5">
                  <h3 className="text-sm font-semibold text-textp">Active Job Posts</h3>
                  <Link to="/employer/jobs" className="flex items-center gap-1 text-xs font-semibold text-primary">Manage <ArrowRight size={13} /></Link>
                </div>
                {data.active_jobs.length ? (
                  <div className="divide-y divide-borderc">
                    {data.active_jobs.map((j) => (
                      <div key={j.id} className="flex items-center justify-between px-5 py-3.5">
                        <div className="min-w-0">
                          <Link to={`/jobs/${j.id}`} className="truncate text-sm font-medium text-textp hover:text-primary">{j.title}</Link>
                          <p className="text-xs text-texts">{j.applicants} applicants · Posted {j.posted_on}</p>
                        </div>
                        <StatusBadge status={j.status} />
                      </div>
                    ))}
                  </div>
                ) : <p className="p-5 text-sm text-texts">No active jobs. <Link to="/employer/jobs?new=1" className="font-semibold text-primary">Post your first job</Link></p>}
              </div>
            </div>
          </>
        )}
      </AsyncBlock>
    </DashboardShell>
  );
}
