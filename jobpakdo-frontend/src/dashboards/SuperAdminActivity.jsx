import React, { useState } from "react";
import { Link } from "react-router-dom";
import DashboardShell from "../components/DashboardShell";
import { adminNav } from "./adminNav";
import DataTable from "../components/ui/DataTable";
import { Input } from "../components/ui/Form";
import Button from "../components/ui/Button";
import { Pagination } from "../components/ui/Misc";
import { AsyncBlock } from "../components/ui/State";
import { useApi } from "../hooks/useApi";

const columns = [
  { key: "user", label: "Account", render: (row) => `${row.user?.name ?? "Account"} (#${row.user_id})` },
  { key: "role", label: "Current role", render: (row) => row.user?.role?.replaceAll("_", " ") },
  { key: "event", label: "Action", render: (row) => <span className="capitalize">{row.event.replace(/[._]/g, " ")}</span> },
  { key: "created_at", label: "Time", render: (row) => new Date(row.created_at).toLocaleString() },
];

export default function SuperAdminActivity() {
  const [page, setPage] = useState(1);
  const [draft, setDraft] = useState("");
  const [userId, setUserId] = useState("");
  const { data, meta, loading, error, reload } = useApi("/super-admin/activity", { page, user_id: userId });

  return (
    <DashboardShell nav={adminNav} title="User Activity">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <Button as={Link} to="/super-admin/jobs" variant="secondary" size="sm">Back to jobs</Button>
          <Button as={Link} to="/super-admin/traffic" variant="secondary" size="sm">Traffic analytics</Button>
        </div>
        <form className="flex items-center gap-2" onSubmit={(event) => {
          event.preventDefault();
          setUserId(draft);
          setPage(1);
        }}>
          <Input type="number" min={1} step={1} aria-label="Filter by account ID" placeholder="Account ID" value={draft} onChange={(event) => setDraft(event.target.value)} />
          <Button type="submit" size="sm">Filter</Button>
        </form>
      </div>
      <AsyncBlock loading={loading} error={error} onRetry={reload} hasData={!!data}>
        <DataTable columns={columns} rows={data || []} emptyLabel="No activity found" />
        {meta?.total_pages > 1 && <div className="mt-6"><Pagination page={page} total={meta.total_pages} onChange={setPage} /></div>}
      </AsyncBlock>
    </DashboardShell>
  );
}
