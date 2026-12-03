import React, { useState } from "react";
import { Rss } from "lucide-react";
import DashboardShell from "../components/DashboardShell";
import { employerNav } from "./employerNav";
import FeedCard, { PostComposer } from "../components/cards/FeedCard";
import { EmptyState, Pagination } from "../components/ui/Misc";
import { AsyncBlock, CardSkeletons } from "../components/ui/State";
import { useApi } from "../hooks/useApi";
import { useAuth } from "../context/AuthContext";

export default function EmployerPosts() {
  const { user } = useAuth();
  const [page, setPage] = useState(1);
  const companyId = user?.company?.id;
  const { data, meta, loading, error, reload, setData } = useApi(companyId ? "/feed" : null, { company_id: companyId, page });
  const posts = data || [];

  return (
    <DashboardShell nav={employerNav} title="Company Posts">
      <div className="mx-auto max-w-2xl space-y-5">
        <PostComposer
          name={user?.company?.name}
          avatar={user?.company?.logo_url}
          placeholder={`Share an update from ${user?.company?.name || "your company"}`}
          onPost={(p) => setData((l) => [p, ...(l || [])])}
        />
        <AsyncBlock loading={loading} error={error} onRetry={reload} hasData={!!data} skeleton={<CardSkeletons count={2} className="space-y-5" itemClass="h-40" />}>
          {posts.length ? (
            posts.map((p) => <FeedCard key={p.id} post={p} onDeleted={(id) => setData((l) => l.filter((x) => x.id !== id))} />)
          ) : (
            <EmptyState icon={Rss} title="No company updates yet" description="Posts you publish appear on your company page and in the professional feed." />
          )}
          {meta?.total_pages > 1 && <Pagination page={page} total={meta.total_pages} onChange={setPage} />}
        </AsyncBlock>
      </div>
    </DashboardShell>
  );
}
