import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { MapPin, Briefcase, Users } from "lucide-react";
import DashboardShell from "../components/DashboardShell";
import { employerNav } from "./employerNav";
import { SearchInput, Select } from "../components/ui/Form";
import { Badge, EmptyState, Pagination } from "../components/ui/Misc";
import { Avatar } from "../components/ui/Avatar";
import PremiumBadge from "../components/ui/PremiumBadge";
import { AsyncBlock, CardSkeletons } from "../components/ui/State";
import Button from "../components/ui/Button";
import { useApi } from "../hooks/useApi";
import { useStartConversation } from "../hooks/useJobActions";

export default function EmployerCandidateSearch() {
  const [draft, setDraft] = useState("");
  const [q, setQ] = useState("");
  const [experience, setExperience] = useState("");
  const [page, setPage] = useState(1);
  const startConversation = useStartConversation();

  useEffect(() => {
    const t = setTimeout(() => { setQ(draft.trim()); setPage(1); }, 350);
    return () => clearTimeout(t);
  }, [draft]);

  const { data, meta, loading, error, reload } = useApi("/candidates/search", { q, experience, page });
  const candidates = data || [];

  return (
    <DashboardShell nav={employerNav} title="Candidate Search">
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="flex-1"><SearchInput value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Search by name, role, or skill" /></div>
        <Select className="sm:w-52" value={experience} onChange={(e) => { setExperience(e.target.value); setPage(1); }} aria-label="Experience level">
          <option value="">All Experience Levels</option>
          <option value="fresher">Fresher / Student</option>
          <option value="experienced">Experienced</option>
          <option value="freelancer">Freelancer / Gig</option>
        </Select>
      </div>

      <p className="mt-4 text-sm text-texts">{meta?.total ?? "…"} candidates found · only candidates who made their resume visible appear here</p>

      <div className="mt-4">
        <AsyncBlock loading={loading} error={error} onRetry={reload} hasData={!!data} skeleton={<CardSkeletons count={4} itemClass="h-44" />}>
          {candidates.length ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {candidates.map((c) => (
                <div key={c.id} className="flex flex-col rounded-card border border-borderc bg-white p-5 shadow-softer">
                  <div className="flex items-start gap-3">
                    <Avatar src={c.avatar} name={c.name} className="h-12 w-12 rounded-full" />
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-1.5 text-[15px] font-semibold text-textp">{c.name} {c.is_premium && <PremiumBadge />}</p>
                      <p className="truncate text-sm text-texts">{c.role}</p>
                      <div className="mt-1 flex gap-3 text-xs text-texts">
                        <span className="flex items-center gap-1"><MapPin size={11} /> {c.location}</span>
                        <span className="flex items-center gap-1"><Briefcase size={11} /> {c.exp}</span>
                      </div>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {c.skills.slice(0, 6).map((s) => <Badge key={s} tone="neutral">{s}</Badge>)}
                  </div>
                  <div className="mt-auto flex gap-2 pt-4">
                    <Button as={Link} to={`/profile/${c.id}`} size="sm" variant="secondary" fullWidth>View Profile</Button>
                    <Button size="sm" fullWidth onClick={() => startConversation(c.id)}>Message</Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState icon={Users} title="No candidates match your search" description="Try a broader keyword or a different experience level." />
          )}
          {meta?.total_pages > 1 && <div className="mt-6"><Pagination page={page} total={meta.total_pages} onChange={setPage} /></div>}
        </AsyncBlock>
      </div>
    </DashboardShell>
  );
}
