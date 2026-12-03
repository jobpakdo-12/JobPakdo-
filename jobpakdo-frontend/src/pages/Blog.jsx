import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Clock, BookOpen } from "lucide-react";
import { EmptyState, Pagination } from "../components/ui/Misc";
import { AsyncBlock, CardSkeletons } from "../components/ui/State";
import { useApi } from "../hooks/useApi";
import { useSeo } from "../hooks/useSeo";

export default function Blog() {
  const [page, setPage] = useState(1);
  const { data, meta, loading, error, reload } = useApi("/blogs", { page, per_page: 12 });
  const posts = data || [];
  useSeo({ title: "Career tips", description: "Practical advice on resumes, interviews, salaries and career growth for job seekers in India." });

  return (
    <div className="container-app py-12">
      <h1 className="text-h2m font-semibold text-textp md:text-h2">Career Tips & Insights</h1>
      <p className="mt-2 max-w-lg text-[15px] text-texts">Practical advice to help you find, land, and grow in your next role.</p>

      <div className="mt-10">
        <AsyncBlock loading={loading} error={error} onRetry={reload} hasData={!!data} skeleton={<CardSkeletons count={6} className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" itemClass="h-72" />}>
          {posts.length ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {posts.map((p) => (
                <Link key={p.id} to={`/blog/${p.slug}`} className="overflow-hidden rounded-card border border-borderc bg-white shadow-softer transition-all hover:-translate-y-0.5 hover:shadow-soft">
                  {p.img ? <img src={p.img} alt="" loading="lazy" className="h-44 w-full object-cover" /> : <div className="h-44 bg-gradient-to-br from-primary-50 to-primary-100" />}
                  <div className="p-5">
                    <span className="rounded-pill bg-primary-50 px-2.5 py-1 text-xs font-semibold text-primary-700">{p.tag}</span>
                    <h3 className="mt-3 text-[15px] font-semibold leading-snug text-textp">{p.title}</h3>
                    <p className="mt-2 line-clamp-2 text-sm text-texts">{p.excerpt}</p>
                    <p className="mt-3 flex items-center gap-1.5 text-xs text-texts"><Clock size={12} /> {p.read} · {p.date}</p>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState icon={BookOpen} title="No articles yet" description="Career tips and guides will be published here soon." />
          )}
          {meta?.total_pages > 1 && <div className="mt-10"><Pagination page={page} total={meta.total_pages} onChange={setPage} /></div>}
        </AsyncBlock>
      </div>
    </div>
  );
}
