import React, { useEffect, useState } from "react";
import { Building2 } from "lucide-react";
import { SearchInput, Select } from "../components/ui/Form";
import { EmptyState, Pagination } from "../components/ui/Misc";
import { AsyncBlock, CardSkeletons } from "../components/ui/State";
import CompanyCard from "../components/cards/CompanyCard";
import { useApi } from "../hooks/useApi";
import { useSeo } from "../hooks/useSeo";

export default function CompanyDirectory() {
  const [draft, setDraft] = useState("");
  const [q, setQ] = useState("");
  const [industry, setIndustry] = useState("");
  const [page, setPage] = useState(1);

  // Debounce typing so we don't hit the API on every keystroke.
  useEffect(() => {
    const t = setTimeout(() => { setQ(draft.trim()); setPage(1); }, 350);
    return () => clearTimeout(t);
  }, [draft]);

  const { data, meta, loading, error, reload } = useApi("/companies", { q, industry, page, per_page: 24 });
  const companies = data || [];
  useSeo({ title: "Companies hiring", description: "Explore companies hiring on JobPakdo.in — see open jobs, company profiles and updates." });

  return (
    <div className="container-app py-8">
      <h1 className="text-h3m font-semibold text-textp md:text-h3">Company Directory</h1>
      <p className="mt-1 text-sm text-texts">Explore {meta?.total ?? "…"} companies hiring on JobPakdo</p>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <div className="flex-1"><SearchInput value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Search companies by name or industry" /></div>
        <Select className="sm:w-56" value={industry} onChange={(e) => { setIndustry(e.target.value); setPage(1); }} aria-label="Filter by industry">
          <option value="">All Industries</option>
          {(meta?.industries || []).map((i) => <option key={i} value={i}>{i}</option>)}
        </Select>
      </div>

      <div className="mt-8">
        <AsyncBlock loading={loading} error={error} onRetry={reload} hasData={!!data} skeleton={<CardSkeletons count={8} className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4" itemClass="h-48" />}>
          {companies.length ? (
            <div className={`grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4 ${loading ? "opacity-60" : ""}`}>
              {companies.map((c) => <CompanyCard key={c.id} company={c} />)}
            </div>
          ) : (
            <EmptyState icon={Building2} title="No companies found" description="Try a different name or industry." />
          )}
          {meta?.total_pages > 1 && <div className="mt-10"><Pagination page={page} total={meta.total_pages} onChange={setPage} /></div>}
        </AsyncBlock>
      </div>
    </div>
  );
}
