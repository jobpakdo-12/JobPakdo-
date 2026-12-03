import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { TrendingUp, Users, Rss } from "lucide-react";
import FeedCard, { PostComposer } from "../components/cards/FeedCard";
import { CompanyLogo, Avatar } from "../components/ui/Avatar";
import { EmptyState } from "../components/ui/Misc";
import { CardSkeletons, ErrorState } from "../components/ui/State";
import Button from "../components/ui/Button";
import { useAuth } from "../context/AuthContext";
import AdSlot from "../components/AdSlot";
import { useSeo } from "../hooks/useSeo";
import { useApi } from "../hooks/useApi";
import { api } from "../lib/api";
import { isAdminRole, dashboardPathFor } from "../lib/format";

export default function Feed() {
  const { user } = useAuth();
  const [posts, setPosts] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const companies = useApi("/companies", { per_page: 4 });
  useSeo({ title: "Professional feed", noindex: true });

  const load = async (p = 1) => {
    p === 1 ? setLoading(true) : setLoadingMore(true);
    setError(null);
    try {
      const res = await api.get("/feed", { page: p, per_page: 10 });
      setPosts((prev) => (p === 1 ? res.data : [...prev, ...res.data.filter((x) => !prev.some((y) => y.id === x.id))]));
      setPage(p);
      setHasMore(res.meta.page < res.meta.total_pages);
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  useEffect(() => { load(1); }, []);

  const isEmployer = user?.role === "employer";
  const displayName = isEmployer && user?.company?.name ? user.company.name : user?.name;
  const avatar = isEmployer ? user?.company?.logo_url : user?.avatar_url;

  return (
    <div className="container-app py-8">
      <div className="grid gap-6 lg:grid-cols-[260px_1fr_300px]">
        {/* Left profile summary */}
        <aside className="hidden lg:block">
          <div className="sticky top-24 space-y-5">
            <div className="overflow-hidden rounded-card border border-borderc bg-white shadow-softer">
              <div className="h-16 bg-gradient-to-r from-primary to-primary-dark" />
              <div className="px-5 pb-5 text-center">
                <Avatar src={avatar} name={displayName} className="-mt-8 mx-auto h-16 w-16 rounded-full border-4 border-white" textClassName="text-lg" />
                <p className="mt-2 text-[15px] font-semibold text-textp">{displayName}</p>
                <p className="text-xs text-texts">{isEmployer ? user?.company?.industry : [user?.headline, user?.city].filter(Boolean).join(", ") || "Complete your profile"}</p>
                {isEmployer && (
                  <div className="mt-4 flex justify-center border-t border-borderc pt-4 text-center text-xs text-texts">
                    <div><p className="font-semibold text-textp">{user?.company?.followers ?? 0}</p>Followers</div>
                  </div>
                )}
              </div>
            </div>
            <Link
              to={user?.role === "seeker" ? `/profile/${user.id}` : dashboardPathFor(user?.role)}
              className="block rounded-card border border-borderc bg-white p-4 text-center text-sm font-semibold text-primary shadow-softer"
            >
              {user?.role === "seeker" ? "View Full Profile" : "Go to Dashboard"}
            </Link>
          </div>
        </aside>

        {/* Center feed */}
        <div className="space-y-5">
          {!isAdminRole(user?.role) && (
            <PostComposer
              avatar={avatar}
              name={displayName}
              placeholder={isEmployer ? `Share an update from ${displayName}` : undefined}
              onPost={(p) => setPosts((list) => [p, ...list])}
            />
          )}
          {loading ? (
            <CardSkeletons count={3} className="space-y-5" itemClass="h-48" />
          ) : error ? (
            <ErrorState error={error} onRetry={() => load(1)} />
          ) : posts.length === 0 ? (
            <EmptyState icon={Rss} title="No posts yet" description="Be the first to share an update with the community." />
          ) : (
            <>
              {posts.map((p) => <FeedCard key={p.id} post={p} onDeleted={(id) => setPosts((l) => l.filter((x) => x.id !== id))} />)}
              {hasMore && (
                <div className="flex justify-center">
                  <Button variant="secondary" size="sm" loading={loadingMore} onClick={() => load(page + 1)}>Load more</Button>
                </div>
              )}
            </>
          )}
        </div>

        {/* Right panel */}
        <aside className="hidden lg:block">
          <div className="sticky top-24 space-y-5">
            <div className="rounded-card border border-borderc bg-white p-5 shadow-softer">
              <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-textp">
                <TrendingUp size={16} className="text-primary" /> Explore Jobs
              </h3>
              <ul className="space-y-3">
                {[["#RemoteWork", "/jobs?q=Remote"], ["#InternshipSeason", "/jobs?q=Internship"], ["#FresherJobs", "/jobs?q=Fresher"], ["#GigWork", "/jobs?q=Gig"]].map(([t, to]) => (
                  <li key={t}>
                    <Link to={to} className="text-sm font-medium text-primary hover:underline">{t}</Link>
                  </li>
                ))}
              </ul>
            </div>
            <AdSlot placement="feed" />
            {companies.data?.length > 0 && (
              <div className="rounded-card border border-borderc bg-white p-5 shadow-softer">
                <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-textp">
                  <Users size={16} className="text-primary" /> Companies to Follow
                </h3>
                <ul className="space-y-4">
                  {companies.data.map((c) => (
                    <li key={c.id}>
                      <Link to={`/companies/${c.id}`} className="flex items-center gap-3">
                        {c.logo_url ? <Avatar src={c.logo_url} name={c.name} className="h-9 w-9 rounded-lg" /> : <CompanyLogo name={c.name} className="h-9 w-9 rounded-lg" textClassName="text-xs" />}
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-textp hover:text-primary">{c.name}</p>
                          <p className="text-xs text-texts">{c.industry}</p>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
