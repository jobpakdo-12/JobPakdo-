import React from "react";
import { Link } from "react-router-dom";
import { Briefcase, BadgeCheck } from "lucide-react";
import { CompanyLogo, Avatar } from "../ui/Avatar";
import { useFollowCompany } from "../../hooks/useJobActions";
import { useAuth } from "../../context/AuthContext";

export default function CompanyCard({ company }) {
  const [following, toggle, busy] = useFollowCompany(company);
  const { user } = useAuth();
  const isOwn = user?.company?.id === company.id;

  return (
    <div className="flex flex-col rounded-card border border-borderc bg-white p-5 text-center shadow-softer transition-all hover:-translate-y-0.5 hover:shadow-soft">
      <Link to={`/companies/${company.id}`}>
        {company.logo_url ? (
          <Avatar src={company.logo_url} name={company.name} className="mx-auto h-16 w-16 rounded-2xl border border-borderc" />
        ) : (
          <CompanyLogo name={company.name} className="mx-auto h-16 w-16 rounded-2xl border border-borderc" textClassName="text-lg" />
        )}
        <div className="mt-3 flex items-center justify-center gap-1">
          <p className="line-clamp-1 text-[15px] font-semibold text-textp">{company.name}</p>
          {company.verified && <BadgeCheck size={15} className="shrink-0 text-primary" aria-label="Verified" />}
        </div>
      </Link>
      <p className="text-xs text-texts">{company.industry}</p>
      <p className="mt-2 flex items-center justify-center gap-1 text-xs font-medium text-texts">
        <Briefcase size={12} /> {company.openJobs} open job{company.openJobs === 1 ? "" : "s"}
      </p>
      {!isOwn && (
        <button
          onClick={toggle}
          disabled={busy}
          className={`mt-auto w-full rounded-pill py-2 text-xs font-semibold transition-colors ${
            following ? "bg-primary-50 text-primary" : "border border-primary text-primary hover:bg-primary-50"
          } mt-4`}
        >
          {following ? "Following" : "Follow"}
        </button>
      )}
    </div>
  );
}
