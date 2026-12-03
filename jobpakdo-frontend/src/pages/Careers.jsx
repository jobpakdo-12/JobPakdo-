import React from "react";
import { Link } from "react-router-dom";
import { Briefcase, Mail } from "lucide-react";
import JobCard from "../components/cards/JobCard";
import { EmptyState } from "../components/ui/Misc";
import { CardSkeletons } from "../components/ui/State";
import { useApi } from "../hooks/useApi";
import { useSeo } from "../hooks/useSeo";
import { useSite, useCompanyName } from "../context/SiteContext";

/** Careers at the company running JobPakdo. Open roles are real job posts from the company set in Admin → Settings. */
export default function Careers() {
  const { settings, loaded } = useSite();
  const company = useCompanyName();
  const companyId = settings.careers_company_id;
  const jobs = useApi(companyId ? "/jobs" : null, { company_id: companyId, per_page: 50 });
  useSeo({ title: "Careers", description: `Work with ${company} on JobPakdo.in.` });

  return (
    <div className="container-app py-14">
      <div className="mx-auto max-w-2xl text-center">
        <h1 className="text-h2m font-semibold text-textp md:text-h2">Careers at {company}</h1>
        <p className="mt-4 text-[15px] leading-relaxed text-texts">
          We're building a simpler, more transparent way for people across India to find work and for employers to hire.
        </p>
      </div>

      <div className="mx-auto mt-12 max-w-4xl">
        {!loaded || (companyId && jobs.loading && !jobs.data) ? (
          <CardSkeletons count={2} itemClass="h-56" />
        ) : jobs.data?.length ? (
          <>
            <h2 className="mb-5 text-h3m font-semibold text-textp">Open roles</h2>
            <div className="grid gap-5 sm:grid-cols-2">{jobs.data.map((j) => <JobCard key={j.id} job={j} />)}</div>
          </>
        ) : (
          <EmptyState icon={Briefcase} title="No open roles right now" description="We post every opening here on JobPakdo. Follow us or check back soon." />
        )}
        {settings.careers_email && (
          <p className="mt-8 flex items-center justify-center gap-2 text-center text-sm text-texts">
            <Mail size={15} /> Want to work with us anyway? Write to <span className="select-all font-semibold text-textp">{settings.careers_email}</span>
          </p>
        )}
        {companyId && <p className="mt-3 text-center text-sm"><Link to={`/companies/${companyId}`} className="font-semibold text-primary hover:underline">See our company page</Link></p>}
      </div>
    </div>
  );
}
