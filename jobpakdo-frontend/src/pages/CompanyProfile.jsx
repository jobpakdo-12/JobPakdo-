import React, { useState } from "react";
import { useParams, Link } from "react-router-dom";
import { Globe, MapPin, Users, Briefcase, BadgeCheck, Building2, Rss } from "lucide-react";
import Button from "../components/ui/Button";
import { Tabs, EmptyState } from "../components/ui/Misc";
import { CompanyLogo, Avatar } from "../components/ui/Avatar";
import { PageLoader, ErrorState } from "../components/ui/State";
import JobCard from "../components/cards/JobCard";
import FeedCard from "../components/cards/FeedCard";
import { useApi } from "../hooks/useApi";
import { useFollowCompany } from "../hooks/useJobActions";
import { useAuth } from "../context/AuthContext";
import { useSeo } from "../hooks/useSeo";

export default function CompanyProfile() {
  const { id } = useParams();
  const { data, loading, error, reload } = useApi(`/companies/${id}`, null, { keepPrevious: false });

  if (loading && !data) return <PageLoader />;
  if (error) {
    return (
      <div className="container-app py-16">
        {error.status === 404 ? (
          <EmptyState icon={Building2} title="Company not found" description="This company page is not available." action={<Button as={Link} to="/companies" size="sm">Browse companies</Button>} />
        ) : (
          <ErrorState error={error} onRetry={reload} />
        )}
      </div>
    );
  }
  if (!data) return null;
  return <CompanyView key={data.company.id} company={data.company} jobs={data.jobs} posts={data.posts} />;
}

function CompanyView({ company, jobs, posts: initialPosts }) {
  const [tab, setTab] = useState("Open Jobs");
  const [posts, setPosts] = useState(initialPosts);
  const [following, toggleFollow, busy] = useFollowCompany(company);
  const [followers, setFollowers] = useState(company.followers);
  const { user } = useAuth();
  const isOwner = user?.company?.id === company.id;

  useSeo({
    title: `${company.name} — Jobs & Company Profile`,
    description: `${company.name}${company.industry ? ` (${company.industry})` : ""} is hiring on JobPakdo. ${company.about || ""}`,
    image: company.logo_url,
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: company.name,
      ...(company.website ? { url: company.website.startsWith("http") ? company.website : `https://${company.website}` } : {}),
      ...(company.logo_url ? { logo: company.logo_url } : {}),
    },
  });

  const onFollow = async () => {
    const was = following;
    await toggleFollow();
    setFollowers((f) => Math.max(0, f + (was ? -1 : 1)));
  };

  const website = company.website ? (company.website.startsWith("http") ? company.website : `https://${company.website}`) : null;

  return (
    <div>
      {company.cover_url ? (
        <img src={company.cover_url} alt="" className="h-44 w-full object-cover sm:h-56" />
      ) : (
        <div className="h-44 bg-gradient-to-r from-primary to-primary-dark sm:h-56" />
      )}
      <div className="container-app -mt-16">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex items-end gap-5">
            {company.logo_url ? (
              <Avatar src={company.logo_url} name={company.name} className="h-28 w-28 rounded-2xl border-4 border-white bg-white shadow-lift" />
            ) : (
              <CompanyLogo name={company.name} className="h-28 w-28 rounded-2xl border-4 border-white shadow-lift" textClassName="text-3xl" />
            )}
            <div className="pb-1">
              <h1 className="flex items-center gap-1.5 text-h3m font-semibold text-textp md:text-h3">
                {company.name} {company.verified && <BadgeCheck size={19} className="text-primary" aria-label="Verified" />}
              </h1>
              <p className="text-sm text-texts">{company.industry} · {followers} follower{followers === 1 ? "" : "s"}</p>
            </div>
          </div>
          {isOwner ? (
            <Button as={Link} to="/employer/company" variant="secondary" size="md">Edit Company Page</Button>
          ) : (
            <Button onClick={onFollow} variant={following ? "secondary" : "primary"} size="md" loading={busy}>
              {following ? "Following" : "Follow Company"}
            </Button>
          )}
        </div>

        <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-texts">
          {website && <a href={website} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 hover:text-primary"><Globe size={14} /> {company.website}</a>}
          {company.hq && <span className="flex items-center gap-1.5"><MapPin size={14} /> {company.hq}</span>}
          {company.size && <span className="flex items-center gap-1.5"><Users size={14} /> {company.size} employees</span>}
          <span className="flex items-center gap-1.5"><Briefcase size={14} /> {company.openJobs} open job{company.openJobs === 1 ? "" : "s"}</span>
        </div>

        <div className="mt-8 grid gap-8 pb-12 lg:grid-cols-[1fr_300px]">
          <div>
            <Tabs tabs={["Open Jobs", "About", "Updates"]} active={tab} onChange={setTab} />
            <div className="mt-6">
              {tab === "Open Jobs" && (
                jobs.length ? (
                  <div className="grid gap-5 sm:grid-cols-2">
                    {jobs.map((j) => <JobCard key={j.id} job={j} />)}
                  </div>
                ) : (
                  <EmptyState icon={Briefcase} title="No open positions right now" description="Follow this company to hear about new openings first." />
                )
              )}
              {tab === "About" && (
                <div className="rounded-card border border-borderc bg-white p-6 text-[15px] leading-relaxed text-texts shadow-softer">
                  <p className="whitespace-pre-line">{company.about || `${company.name} hasn't added a description yet.`}</p>
                </div>
              )}
              {tab === "Updates" && (
                posts.length ? (
                  <div className="space-y-5">
                    {posts.map((p) => <FeedCard key={p.id} post={p} onDeleted={(pid) => setPosts((l) => l.filter((x) => x.id !== pid))} />)}
                  </div>
                ) : (
                  <EmptyState icon={Rss} title="No updates yet" description="Company posts will appear here." />
                )
              )}
            </div>
          </div>

          <aside className="space-y-5">
            <div className="rounded-card border border-borderc bg-white p-5 shadow-softer">
              <h3 className="text-sm font-semibold text-textp">Company Snapshot</h3>
              <dl className="mt-4 space-y-3 text-sm">
                {[["Industry", company.industry], ["Company size", company.size], ["Headquarters", company.hq], ["Founded", company.founded]]
                  .filter(([, v]) => v)
                  .map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-3">
                      <dt className="text-texts">{k}</dt>
                      <dd className="text-right font-medium text-textp">{v}</dd>
                    </div>
                  ))}
              </dl>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
