import React from "react";
import { Link } from "react-router-dom";
import { Bookmark } from "lucide-react";
import DashboardShell from "../components/DashboardShell";
import { seekerNav } from "./seekerNav";
import JobCard from "../components/cards/JobCard";
import Button from "../components/ui/Button";
import { EmptyState } from "../components/ui/Misc";
import { AsyncBlock, CardSkeletons } from "../components/ui/State";
import { useApi } from "../hooks/useApi";

export default function SeekerSaved() {
  const { data, meta, loading, error, reload, setData } = useApi("/saved-jobs", { per_page: 60 });
  const saved = data || [];

  // Remove a card as soon as it's unsaved.
  const onSavedChange = (id) => (isSaved) => {
    if (!isSaved) setData((l) => l.filter((j) => j.id !== id));
  };

  return (
    <DashboardShell nav={seekerNav} title="Saved Jobs">
      <p className="mb-5 text-sm text-texts">
        {saved.length} job{saved.length === 1 ? "" : "s"} saved
        {meta?.limit ? ` · Free plan limit: ${meta.limit}. ` : ""}
        {meta?.limit ? <Link to="/pricing" className="font-semibold text-primary hover:underline">Go unlimited</Link> : null}
      </p>
      <AsyncBlock loading={loading} error={error} onRetry={reload} hasData={!!data} skeleton={<CardSkeletons count={3} className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" itemClass="h-60" />}>
        {saved.length ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {saved.map((j) => <JobCard key={j.id} job={j} onSavedChange={onSavedChange(j.id)} />)}
          </div>
        ) : (
          <EmptyState
            icon={Bookmark}
            title="No saved jobs yet"
            description="Tap the bookmark icon on any job to save it for later."
            action={<Button as={Link} to="/jobs" size="sm">Browse Jobs</Button>}
          />
        )}
      </AsyncBlock>
    </DashboardShell>
  );
}
