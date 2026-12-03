import React, { useEffect, useMemo, useState } from "react";
import { isAdminRole } from "../lib/format";
import { Link, useSearchParams } from "react-router-dom";
import { SlidersHorizontal, X, Bookmark, Search, Lock, Crown } from "lucide-react";
import AdSlot from "../components/AdSlot";
import { useSeo } from "../hooks/useSeo";
import { Checkbox, Select, SearchInput } from "../components/ui/Form";
import { Chip, Pagination, EmptyState } from "../components/ui/Misc";
import { AsyncBlock, CardSkeletons } from "../components/ui/State";
import Button from "../components/ui/Button";
import JobCard from "../components/cards/JobCard";
import { useApi } from "../hooks/useApi";
import { useAuth } from "../context/AuthContext";

const filterGroups = {
  "Job Type": ["Full-time", "Part-time", "Internship", "Gig", "Contract"],
  Experience: ["Fresher", "Any"],
  Location: ["Bengaluru", "Mumbai", "Pune", "Hyderabad", "Delhi", "Chennai", "Remote"],
};

const PAGE_SIZE = 12;

export default function JobListing() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [showFilters, setShowFilters] = useState(false);
  const [checked, setChecked] = useState({});
  const [sort, setSort] = useState("relevance");
  const [page, setPage] = useState(1);
  const [draft, setDraft] = useState(searchParams.get("q") || "");
  const [adv, setAdv] = useState({ salary_min: "", posted_within: "", verified_only: false });
  const { user } = useAuth();
  const canAdvanced = !!user && (user.is_premium || user.role === "employer" || isAdminRole(user.role));
  const setAdvanced = (k, v) => {
    setAdv((a) => ({ ...a, [k]: v }));
    setPage(1);
  };

  const q = searchParams.get("q") || "";
  const loc = searchParams.get("loc") || "";
  const category = searchParams.get("category") || "";
  useEffect(() => {
    setDraft(q);
    setPage(1);
  }, [q, loc, category]);

  const toggle = (k) => {
    setChecked((c) => ({ ...c, [k]: !c[k] }));
    setPage(1);
  };
  const activeChips = Object.keys(checked).filter((k) => checked[k]);

  const params = useMemo(() => {
    const pick = (group) => filterGroups[group].filter((o) => checked[o]);
    const locations = pick("Location");
    if (loc) locations.push(loc);
    return {
      q,
      category,
      type: pick("Job Type"),
      experience: pick("Experience"),
      location: locations,
      remote: checked["Remote only"] ? 1 : undefined,
      featured: checked["Verified"] ? 1 : undefined,
      ...(canAdvanced ? { salary_min: adv.salary_min, posted_within: adv.posted_within, verified_only: adv.verified_only ? 1 : undefined } : {}),
      sort,
      page,
      per_page: PAGE_SIZE,
    };
  }, [q, loc, category, checked, sort, page, adv, canAdvanced]);

  const { data, meta, loading, error, reload } = useApi("/jobs", params);
  const jobs = data || [];
  const total = meta?.total ?? 0;

  const setParam = (key, value) => {
    setSearchParams((p) => {
      const next = new URLSearchParams(p);
      if (value) next.set(key, value);
      else next.delete(key);
      return next;
    });
    setPage(1);
  };

  useSeo({
    title: q ? `${q} jobs${loc ? ` in ${loc}` : ""}` : category ? `${category} jobs` : loc ? `Jobs in ${loc}` : "Find jobs",
    description: `Browse ${q || category || ""} jobs${loc ? ` in ${loc}` : " across India"} — full-time, internships, remote and gig work from reviewed employers on JobPakdo.`,
  });

  const clearAll = () => {
    setChecked({});
    setAdv({ salary_min: "", posted_within: "", verified_only: false });
    setSearchParams({});
    setDraft("");
    setPage(1);
  };

  const submitSearch = (e) => {
    e.preventDefault();
    setParam("q", draft.trim());
  };

  return (
    <div className="container-app py-8">
      <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-h3m font-semibold text-textp md:text-h3">Find your next job</h1>
          <p className="mt-1 text-sm text-texts" aria-live="polite">
            {loading && !data ? "Searching…" : `${total} job${total === 1 ? "" : "s"} matching your search`}
          </p>
        </div>
        <form onSubmit={submitSearch} className="flex w-full gap-2 md:w-[420px]">
          <div className="flex-1"><SearchInput value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Title, skill or company" /></div>
          <Button type="submit" size="md" icon={Search} aria-label="Search" />
        </form>
      </div>

      {(q || loc || category) && (
        <div className="mb-5 flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-texts">Searching:</span>
          {q && <Chip onRemove={() => { setParam("q", ""); setDraft(""); }}>"{q}"</Chip>}
          {loc && <Chip onRemove={() => setParam("loc", "")}>{loc}</Chip>}
          {category && <Chip onRemove={() => setParam("category", "")}>{category}</Chip>}
          <button onClick={clearAll} className="text-xs font-medium text-primary hover:underline">Clear all</button>
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-[280px_1fr]">
        <aside className="hidden lg:block">
          <FilterPanel checked={checked} toggle={toggle} adv={adv} setAdvanced={setAdvanced} canAdvanced={canAdvanced} />
        </aside>

        <button
          onClick={() => setShowFilters(true)}
          className="flex items-center gap-2 self-start rounded-pill border border-borderc bg-white px-4 py-2.5 text-sm font-semibold text-textp lg:hidden"
        >
          <SlidersHorizontal size={16} /> Filters {activeChips.length > 0 && `(${activeChips.length})`}
        </button>

        <div>
          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-2">
              {activeChips.length === 0 && <p className="text-sm text-texts">No filters applied</p>}
              {activeChips.map((k) => (
                <Chip key={k} onRemove={() => toggle(k)}>{k === "Verified" ? "Featured / Verified" : k}</Chip>
              ))}
            </div>
            <div className="flex items-center gap-3">
              {(!user || user.role === "seeker") && (
                <Link to="/seeker/saved" className="flex items-center gap-1.5 text-sm font-medium text-primary hover:text-primary-dark">
                  <Bookmark size={15} /> Saved Jobs
                </Link>
              )}
              <Select className="w-48" value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }} aria-label="Sort jobs">
                <option value="relevance">Sort: Relevance</option>
                <option value="recent">Sort: Most Recent</option>
                <option value="salary">Sort: Salary (High-Low)</option>
              </Select>
            </div>
          </div>

          <AsyncBlock
            loading={loading}
            error={error}
            onRetry={reload}
            hasData={!!data}
            skeleton={<CardSkeletons count={4} itemClass="h-60" />}
          >
            {jobs.length > 0 ? (
              <div className={`grid gap-5 sm:grid-cols-2 transition-opacity ${loading ? "opacity-60" : ""}`}>
                {jobs.map((j, i) => (
                  <React.Fragment key={j.id}>
                    <JobCard job={j} />
                    {i === 3 && <AdSlot placement="jobs" className="sm:col-span-2" />}
                  </React.Fragment>
                ))}
              </div>
            ) : (
              <EmptyState
                icon={SlidersHorizontal}
                title="No jobs match your filters"
                description="Try removing a filter or searching a different keyword."
                action={<Button size="sm" onClick={clearAll}>Clear Filters</Button>}
              />
            )}

            {meta?.total_pages > 1 && (
              <div className="mt-10">
                <Pagination page={page} total={meta.total_pages} onChange={(p) => { setPage(p); window.scrollTo({ top: 0, behavior: "smooth" }); }} />
              </div>
            )}
          </AsyncBlock>
        </div>
      </div>

      {showFilters && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="absolute inset-0 bg-textp/40" onClick={() => setShowFilters(false)} />
          <div className="relative ml-auto h-full w-[85%] max-w-sm overflow-y-auto bg-white p-5 animate-fadeUp">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-base font-semibold text-textp">Filters</h3>
              <button onClick={() => setShowFilters(false)} aria-label="Close filters"><X size={20} /></button>
            </div>
            <FilterPanel checked={checked} toggle={toggle} adv={adv} setAdvanced={setAdvanced} canAdvanced={canAdvanced} />
            <Button size="md" fullWidth className="mt-6" onClick={() => setShowFilters(false)}>
              Show {total} Jobs
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

const SALARY_OPTIONS = [["", "Any salary"], ["300000", "₹3 LPA +"], ["600000", "₹6 LPA +"], ["1000000", "₹10 LPA +"], ["2000000", "₹20 LPA +"]];
const POSTED_OPTIONS = [["", "Any time"], ["1", "Last 24 hours"], ["3", "Last 3 days"], ["7", "Last 7 days"], ["30", "Last 30 days"]];

function FilterPanel({ checked, toggle, adv, setAdvanced, canAdvanced }) {
  return (
    <div className="space-y-7">
      {Object.entries(filterGroups).map(([group, options]) => (
        <div key={group}>
          <h4 className="mb-3 text-sm font-semibold text-textp">{group}</h4>
          <div className="space-y-2.5">
            {options.map((opt) => (
              <div key={opt}><Checkbox label={opt} checked={!!checked[opt]} onChange={() => toggle(opt)} /></div>
            ))}
          </div>
        </div>
      ))}
      <div>
        <h4 className="mb-3 text-sm font-semibold text-textp">Other</h4>
        <div className="space-y-2.5">
          <div><Checkbox label="Remote only" checked={!!checked["Remote only"]} onChange={() => toggle("Remote only")} /></div>
          <div><Checkbox label="Featured jobs only" checked={!!checked["Verified"]} onChange={() => toggle("Verified")} /></div>
        </div>
      </div>
      <div className="rounded-card border border-primary-100 bg-primary-50/50 p-4">
        <h4 className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-textp">
          <Crown size={14} className="text-accent" /> Advanced filters
        </h4>
        {canAdvanced ? (
          <div className="space-y-3">
            <Select value={adv.salary_min} onChange={(e) => setAdvanced("salary_min", e.target.value)} aria-label="Minimum salary">
              {SALARY_OPTIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </Select>
            <Select value={adv.posted_within} onChange={(e) => setAdvanced("posted_within", e.target.value)} aria-label="Date posted">
              {POSTED_OPTIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </Select>
            <div><Checkbox label="Verified employers only" checked={adv.verified_only} onChange={(v) => setAdvanced("verified_only", v)} /></div>
          </div>
        ) : (
          <div>
            <ul className="space-y-1.5 text-xs text-texts">
              {["Minimum salary", "Date posted", "Verified employers only"].map((f) => (
                <li key={f} className="flex items-center gap-1.5"><Lock size={11} /> {f}</li>
              ))}
            </ul>
            <Link to="/pricing" className="mt-3 inline-block text-xs font-semibold text-primary hover:underline">Unlock with Premium</Link>
          </div>
        )}
      </div>
    </div>
  );
}
