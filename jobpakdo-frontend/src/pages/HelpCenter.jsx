import React, { useMemo, useState } from "react";
import { SearchInput } from "../components/ui/Form";
import { Accordion, EmptyState } from "../components/ui/Misc";
import { User, Building2, ShieldCheck, CreditCard, Search } from "lucide-react";
import { useApi } from "../hooks/useApi";
import { useSeo } from "../hooks/useSeo";
import { CardSkeletons, ErrorState } from "../components/ui/State";

const topics = [
  { icon: User, title: "For Job Seekers", desc: "Profile, applications, saved jobs", keyword: "job" },
  { icon: Building2, title: "For Employers", desc: "Posting jobs, managing applicants", keyword: "post a job" },
  { icon: ShieldCheck, title: "Trust & Safety", desc: "Verification, reporting issues", keyword: "verif" },
  { icon: CreditCard, title: "Billing & Premium", desc: "Subscriptions, invoices, refunds", keyword: "premium" },
];

export default function HelpCenter() {
  const [q, setQ] = useState("");
  const { data, loading, error, reload } = useApi("/faqs");
  const faqs = data || [];
  useSeo({ title: "Help center", description: "Answers to common questions about jobs, hiring, Premium and safety on JobPakdo.in." });

  const filtered = useMemo(
    () => (q ? faqs.filter((f) => (f.q + f.a).toLowerCase().includes(q.toLowerCase())) : faqs),
    [q, faqs]
  );

  return (
    <div className="container-app py-14">
      <div className="mx-auto max-w-xl text-center">
        <h1 className="text-h2m font-semibold text-textp md:text-h2">How can we help?</h1>
        <div className="mt-6"><SearchInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search for answers..." /></div>
      </div>

      <div className="mx-auto mt-12 grid max-w-4xl grid-cols-2 gap-4 lg:grid-cols-4">
        {topics.map((t) => (
          <button
            key={t.title}
            onClick={() => setQ(t.keyword)}
            className="rounded-card border border-borderc bg-white p-5 text-center shadow-softer transition-all hover:-translate-y-0.5 hover:border-primary hover:shadow-soft"
          >
            <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-primary-50 text-primary"><t.icon size={19} /></span>
            <p className="mt-3 text-sm font-semibold text-textp">{t.title}</p>
            <p className="mt-1 text-xs text-texts">{t.desc}</p>
          </button>
        ))}
      </div>

      <div className="mx-auto mt-14 max-w-2xl">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-h3m font-semibold text-textp">Frequently asked questions</h2>
          {q && <button onClick={() => setQ("")} className="text-xs font-medium text-primary hover:underline">Clear search</button>}
        </div>
        {loading && !data ? (
          <CardSkeletons count={4} className="space-y-3" itemClass="h-14" />
        ) : error ? (
          <ErrorState error={error} onRetry={reload} />
        ) : filtered.length ? (
          <Accordion items={filtered} />
        ) : (
          <EmptyState icon={Search} title="No answers found" description="Try a different search term, or contact our support team." />
        )}
      </div>
    </div>
  );
}
