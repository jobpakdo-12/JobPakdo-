import React from "react";
import { Link } from "react-router-dom";
import { Target, Users, ShieldCheck, Rocket } from "lucide-react";
import Button from "../components/ui/Button";
import { useApi } from "../hooks/useApi";
import { useSeo } from "../hooks/useSeo";
import { compact } from "../lib/format";
import { useSite, useCompanyName } from "../context/SiteContext";

const values = [
  { icon: Target, title: "Genuine Opportunities", desc: "Job posts are moderated and can be reported, so listings stay real and relevant." },
  { icon: ShieldCheck, title: "Trust First", desc: "We review employers and show a Verified badge only after checking them." },
  { icon: Users, title: "Community-Led", desc: "A professional feed where candidates and companies share updates and advice." },
  { icon: Rocket, title: "Built for India", desc: "Full-time roles, internships, remote work and gig jobs — priced in rupees." },
];

export default function About() {
  const { data: st } = useApi("/stats");
  const { settings } = useSite();
  const company = useCompanyName();
  useSeo({ title: "About us", description: "JobPakdo.in connects job seekers, gig workers and employers across India with verified employers and moderated job posts." });
  const showCounts = st && st.seekers >= 500 && st.active_jobs >= 50;

  return (
    <div className="container-app py-14">
      <div className="mx-auto max-w-2xl text-center">
        <h1 className="text-h2m font-semibold text-textp md:text-h2">About JobPakdo.in</h1>
        <p className="mt-4 text-[15px] leading-relaxed text-texts">
          JobPakdo.in is a recruitment and professional networking platform that connects job seekers, gig workers
          and employers in one place. It combines job search with a professional feed — because finding your next
          role should feel less like searching, and more like being part of a community.
        </p>
        {settings.company_legal_name && (
          <p className="mt-3 text-sm text-texts">JobPakdo.in is operated by {company}{settings.company_address ? `, ${settings.company_address.split("\n")[0]}` : ""}.</p>
        )}
      </div>

      <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {values.map((v) => (
          <div key={v.title} className="rounded-card border border-borderc bg-white p-6 text-center shadow-softer">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-primary-50 text-primary">
              <v.icon size={20} />
            </span>
            <h3 className="mt-4 text-sm font-semibold text-textp">{v.title}</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-texts">{v.desc}</p>
          </div>
        ))}
      </div>

      {showCounts ? (
        <div className="mx-auto mt-16 grid max-w-3xl grid-cols-2 gap-8 text-center sm:grid-cols-4">
          {[[`${compact(st.seekers)}+`, "Job Seekers"], [`${compact(st.employers)}+`, "Employers"], [compact(st.active_jobs), "Active Jobs"], [`${st.verified_percent}%`, "Verified Companies"]].map(([num, label]) => (
            <div key={label}>
              <p className="text-3xl font-extrabold text-primary">{num}</p>
              <p className="mt-1 text-sm text-texts">{label}</p>
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-16 flex flex-wrap justify-center gap-3">
          <Button as={Link} to="/register" size="md">Create a free account</Button>
          <Button as={Link} to="/contact" variant="secondary" size="md">Contact us</Button>
        </div>
      )}
    </div>
  );
}
