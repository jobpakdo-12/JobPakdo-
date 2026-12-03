import React from "react";
import { Link } from "react-router-dom";
import { Crown, ArrowRight, Calendar, FileCheck, Bookmark, Trophy, Briefcase } from "lucide-react";
import DashboardShell from "../components/DashboardShell";
import { seekerNav as nav } from "./seekerNav";
import { Badge, StatCard } from "../components/ui/Misc";
import { AsyncBlock, CardSkeletons } from "../components/ui/State";
import Button from "../components/ui/Button";
import JobCard from "../components/cards/JobCard";
import { useApi } from "../hooks/useApi";
import { useAuth } from "../context/AuthContext";
import { appStatusTone } from "../lib/format";

export default function SeekerDashboard() {
  const { data, loading, error, reload } = useApi("/seeker/dashboard");
  const { user } = useAuth();
  const pc = data?.profile_completion;

  return (
    <DashboardShell nav={nav} title="Job Seeker Dashboard">
      <p className="mb-5 text-sm text-texts">Welcome back, {user?.name?.split(" ")[0]} 👋</p>
      <AsyncBlock loading={loading} error={error} onRetry={reload} hasData={!!data} skeleton={<CardSkeletons count={4} className="grid gap-4 lg:grid-cols-4" itemClass="h-28" />}>
        {data && (
          <>
            <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
              <StatCard label="Applied" value={data.stats.applied} icon={FileCheck} />
              <StatCard label="Interviews" value={data.stats.interviews} icon={Calendar} />
              <StatCard label="Offers" value={data.stats.offers} icon={Trophy} />
              <StatCard label="Saved Jobs" value={data.stats.saved} icon={Bookmark} />
            </div>

            <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
              <div>
                {/* Profile completion */}
                <div className="rounded-card border border-borderc bg-white p-5 shadow-softer">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h3 className="text-sm font-semibold text-textp">Your profile is {pc.percent}% complete</h3>
                      <p className="mt-1 text-xs text-texts">
                        {pc.missing.length ? `Next: ${pc.missing.slice(0, 2).join(" · ")} — to appear higher in recruiter searches.` : "Great job — your profile is complete!"}
                      </p>
                    </div>
                    {pc.percent < 100 && <Button as={Link} to="/seeker/settings?tab=Profile" variant="secondary" size="sm">Complete Profile</Button>}
                  </div>
                  <div className="mt-4 h-2 w-full rounded-pill bg-slate-100">
                    <div className="h-2 rounded-pill bg-primary transition-all" style={{ width: `${pc.percent}%` }} />
                  </div>
                </div>

                {/* Application tracker */}
                <div className="mt-5 rounded-card border border-borderc bg-white shadow-softer">
                  <div className="flex items-center justify-between border-b border-borderc p-5">
                    <h3 className="text-sm font-semibold text-textp">Application Status Tracker</h3>
                    <Link to="/seeker/applied" className="flex items-center gap-1 text-xs font-semibold text-primary">View all <ArrowRight size={13} /></Link>
                  </div>
                  {data.recent_applications.length ? (
                    <div className="divide-y divide-borderc">
                      {data.recent_applications.map((a) => (
                        <Link key={a.id} to={`/jobs/${a.job_id}`} className="flex items-center justify-between px-5 py-3.5 hover:bg-slate-50">
                          <div>
                            <p className="text-sm font-medium text-textp">{a.role}</p>
                            <p className="text-xs text-texts">{a.company} · Applied {a.date}</p>
                          </div>
                          <Badge tone={appStatusTone[a.status] || "neutral"}>{a.status}</Badge>
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <div className="p-6 text-center text-sm text-texts">
                      You haven't applied to any jobs yet. <Link to="/jobs" className="font-semibold text-primary hover:underline">Browse jobs</Link>
                    </div>
                  )}
                </div>

                {/* Recommended jobs */}
                <div className="mt-5">
                  <div className="mb-4 flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-textp">Recommended for You</h3>
                    <Link to="/jobs" className="flex items-center gap-1 text-xs font-semibold text-primary">Browse all <ArrowRight size={13} /></Link>
                  </div>
                  {data.recommended.length ? (
                    <div className="grid gap-4 sm:grid-cols-2">
                      {data.recommended.map((j) => <JobCard key={j.id} job={j} />)}
                    </div>
                  ) : (
                    <p className="rounded-card border border-dashed border-borderc bg-white/60 p-6 text-center text-sm text-texts">Add skills to your profile to get personalised recommendations.</p>
                  )}
                </div>
              </div>

              <aside className="space-y-5">
                {data.is_premium ? (
                  <div className="rounded-card border border-primary bg-gradient-to-br from-primary-50 to-white p-5">
                    <Crown size={20} className="text-accent" />
                    <h3 className="mt-2 text-sm font-semibold text-textp">You're on {user?.plan?.name || "Premium"}</h3>
                    <p className="mt-1 text-xs text-texts">{user?.plan?.ends_at ? `Active until ${new Date(user.plan.ends_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}` : "Enjoy early access and priority alerts."}</p>
                  </div>
                ) : (
                  <div className="rounded-card border border-primary bg-gradient-to-br from-primary-50 to-white p-5">
                    <Crown size={20} className="text-accent" />
                    <h3 className="mt-2 text-sm font-semibold text-textp">Upgrade to Premium</h3>
                    <p className="mt-1 text-xs text-texts">Get early access to jobs, unlimited saved jobs and priority alerts.</p>
                    <Button as={Link} to="/pricing" size="sm" fullWidth className="mt-4">Upgrade Now</Button>
                  </div>
                )}

                <div className="rounded-card border border-borderc bg-white p-5 shadow-softer">
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-textp"><Calendar size={16} className="text-primary" /> Interview Reminders</h3>
                  <div className="mt-4 space-y-3">
                    {data.interviews.length ? data.interviews.map((i) => (
                      <div key={i.id} className="rounded-xl border border-borderc p-3">
                        <p className="text-sm font-medium text-textp">{i.company}</p>
                        <p className="text-xs text-texts">{i.role}</p>
                        <p className="mt-1 text-xs font-semibold text-primary">{i.time}</p>
                      </div>
                    )) : <p className="text-xs text-texts">No upcoming interviews.</p>}
                  </div>
                </div>

                <div className="rounded-card border border-borderc bg-white p-5 shadow-softer">
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-textp"><Briefcase size={16} className="text-primary" /> Saved Jobs</h3>
                  <p className="mt-1 text-xs text-texts">{data.stats.saved} job{data.stats.saved === 1 ? "" : "s"} saved</p>
                  <Link to="/seeker/saved" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-primary">
                    View saved jobs <ArrowRight size={13} />
                  </Link>
                </div>
              </aside>
            </div>
          </>
        )}
      </AsyncBlock>
    </DashboardShell>
  );
}
