import React from "react";
import { Link } from "react-router-dom";
import { MapPin, Briefcase, Wallet, Clock, Bookmark, BookmarkCheck, BadgeCheck, CheckCircle2 } from "lucide-react";
import { Badge } from "../ui/Misc";
import Button from "../ui/Button";
import { CompanyLogo, Avatar } from "../ui/Avatar";
import { useSaveJob } from "../../hooks/useJobActions";

export default function JobCard({ job, onSavedChange }) {
  const [saved, toggleSave, busy] = useSaveJob(job, onSavedChange);

  return (
    <div className="group flex flex-col rounded-card border border-borderc bg-white p-5 shadow-softer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-soft">
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3.5">
          {job.company_logo ? (
            <Avatar src={job.company_logo} name={job.company} className="h-12 w-12 shrink-0 rounded-xl border border-borderc" />
          ) : (
            <CompanyLogo name={job.company} className="h-12 w-12 shrink-0 rounded-xl border border-borderc" textClassName="text-base" />
          )}
          <div className="min-w-0">
            <Link to={`/jobs/${job.id}`} className="line-clamp-2 text-[15px] font-semibold text-textp hover:text-primary">
              {job.title}
            </Link>
            <p className="flex items-center gap-1 text-sm text-texts">
              <span className="truncate">{job.company}</span>
              {job.company_verified && <BadgeCheck size={14} className="shrink-0 text-primary" aria-label="Verified employer" />}
            </p>
          </div>
        </div>
        <button
          onClick={toggleSave}
          disabled={busy}
          aria-label={saved ? "Remove from saved jobs" : "Save job"}
          aria-pressed={saved}
          className={`shrink-0 rounded-full p-2 transition-colors ${saved ? "text-accent" : "text-texts hover:bg-slate-100"}`}
        >
          {saved ? <BookmarkCheck size={19} /> : <Bookmark size={19} />}
        </button>
      </div>

      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-[13px] text-texts">
        <span className="flex items-center gap-1"><MapPin size={13} /> {job.location}</span>
        <span className="flex items-center gap-1"><Wallet size={13} /> {job.salary}</span>
        <span className="flex items-center gap-1"><Briefcase size={13} /> {job.experience}</span>
        <span className="flex items-center gap-1"><Clock size={13} /> {job.posted}</span>
      </div>

      <div className="mt-3.5 flex flex-wrap gap-2">
        <Badge tone="primary">{job.type}</Badge>
        {job.remote && <Badge tone="success">Remote</Badge>}
        {job.featured && <Badge tone="accent">Featured</Badge>}
        {job.early_access && <Badge tone="warning">Early access</Badge>}
        {job.has_applied && <Badge tone="success"><CheckCircle2 size={12} /> Applied</Badge>}
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-borderc pt-4">
        <p className="line-clamp-1 text-[13px] text-texts">{job.description}</p>
      </div>
      <div className="mt-auto flex gap-2 pt-3">
        <Button as={Link} to={`/jobs/${job.id}`} variant="primary" size="sm" fullWidth>
          {job.has_applied ? "View Application" : "Apply Now"}
        </Button>
        <Button as={Link} to={`/jobs/${job.id}`} variant="secondary" size="sm">
          Details
        </Button>
      </div>
    </div>
  );
}
