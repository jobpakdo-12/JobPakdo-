import { useState } from "react";
import { Link } from "react-router-dom";
import { BarChart, Bar, ResponsiveContainer, XAxis, YAxis, Tooltip } from "recharts";
import { Eye, Users } from "lucide-react";
import DashboardShell from "../components/DashboardShell";
import Button from "../components/ui/Button";
import DataTable from "../components/ui/DataTable";
import { StatCard } from "../components/ui/Misc";
import { AsyncBlock } from "../components/ui/State";
import { useApi } from "../hooks/useApi";
import { number } from "../lib/format";
import { adminNav } from "./adminNav";

const pageColumns = [
  { key: "page", label: "Page" },
  { key: "views", label: "Views", render: (row) => number(row.views) },
];

export default function SuperAdminTraffic() {
  const [days, setDays] = useState(30);
  const { data, loading, error, reload } = useApi("/super-admin/traffic", { days }, { keepPrevious: false });

  return (
    <DashboardShell nav={adminNav} title="Traffic Analytics">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-texts">Page views from visitors who accepted analytics. Unique browsers are an estimate of visitors.</p>
        <div className="flex flex-wrap gap-2">
          <Button as={Link} to="/super-admin/activity" variant="secondary" size="sm">User activity</Button>
          <select aria-label="Traffic date range" className="rounded-card border border-borderc bg-white px-3 py-2 text-sm" value={days} onChange={(event) => setDays(Number(event.target.value))}>
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
          </select>
        </div>
      </div>
      <AsyncBlock loading={loading} error={error} onRetry={reload} hasData={!!data}>
        {data && <>
          <div className="grid gap-4 sm:grid-cols-2">
            <StatCard label="Page views" value={number(data.views)} icon={Eye} />
            <StatCard label="Unique browsers" value={number(data.visitors)} icon={Users} />
          </div>
          <section className="my-5 rounded-card border border-borderc bg-white p-5">
            <h2 className="mb-4 font-semibold">Daily page views (IST)</h2>
            {data.views > 0 ? (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.daily}>
                    <XAxis dataKey="day" tickFormatter={(day) => day.slice(5)} minTickGap={18} />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="views" name="Views" fill="#2563eb" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : <p className="text-sm text-texts">No page views recorded in this period.</p>}
          </section>
          <h2 className="mb-3 font-semibold">Most-viewed pages</h2>
          <DataTable columns={pageColumns} rows={data.pages} emptyLabel="No page views recorded in this period" />
        </>}
      </AsyncBlock>
    </DashboardShell>
  );
}
