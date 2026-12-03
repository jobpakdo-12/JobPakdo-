import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Search, MapPin, ShieldCheck, ArrowRight,
  Laptop, Landmark, Megaphone, HeartPulse, Factory, Hotel, GraduationCap, Zap, TrendingUp, Check,
  UserPlus, FileText, Send, Building2, Briefcase, CalendarCheck, BadgeCheck, Gift,
} from "lucide-react";
import Button from "../components/ui/Button";
import { Input } from "../components/ui/Form";
import { Accordion } from "../components/ui/Misc";
import JobCard from "../components/cards/JobCard";
import CompanyCard from "../components/cards/CompanyCard";
import FeedCard from "../components/cards/FeedCard";
import { useToast } from "../context/ToastContext";
import { categories } from "../data/static";
import AdSlot from "../components/AdSlot";
import { useSeo } from "../hooks/useSeo";
import { useApi } from "../hooks/useApi";
import { api } from "../lib/api";
import { compact } from "../lib/format";
import { CardSkeletons } from "../components/ui/State";

const categoryIcons = {
  IT: Laptop, Finance: Landmark, Marketing: Megaphone, Sales: TrendingUp,
  Healthcare: HeartPulse, Manufacturing: Factory, Hospitality: Hotel,
  Education: GraduationCap, "Gig Jobs": Zap,
};

const quickTags = ["Remote", "Internship", "Fresher", "IT", "Marketing", "Gig Jobs"];

export default function Home() {
  const navigate = useNavigate();
  const toast = useToast();
  const [keyword, setKeyword] = useState("");
  const [location, setLocation] = useState("");
  const [email, setEmail] = useState("");
  const [subscribing, setSubscribing] = useState(false);
  const stats = useApi("/stats");
  const companies = useApi("/companies", { per_page: 6 });
  const jobs = useApi("/jobs", { per_page: 6 });
  const feed = useApi("/feed", { per_page: 2 });
  const faqs = useApi("/faqs");
  useSeo({});

  const handleSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (keyword) params.set("q", keyword);
    if (location) params.set("loc", location);
    navigate(`/jobs${params.toString() ? `?${params}` : ""}`);
  };

  const handleSubscribe = async (e) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      toast("Please enter a valid email address", "error");
      return;
    }
    setSubscribing(true);
    try {
      const res = await api.post("/newsletter", { email: email.trim() });
      toast(res.message);
      setEmail("");
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setSubscribing(false);
    }
  };

  const st = stats.data;
  // Counters appear only once the numbers are meaningful; until then we show what the platform offers.
  const showCounts = st && st.seekers >= 500 && st.active_jobs >= 50;
  const trust = showCounts
    ? [
        [`${compact(st.seekers)}+`, "Job Seekers"],
        [`${compact(st.employers)}+`, "Employers"],
        [compact(st.active_jobs), "Active Jobs"],
        [`${st.verified_percent}%`, "Verified Companies"],
      ]
    : null;

  return (
    <div>
      {/* HERO */}
      <section className="relative overflow-hidden bg-gradient-to-b from-primary-50/60 to-bg pt-16 pb-20 md:pt-24 md:pb-28">
        <div className="container-app grid items-center gap-12 lg:grid-cols-2">
          <div className="animate-fadeUp">
            <span className="inline-flex items-center gap-1.5 rounded-pill bg-primary-100 px-3.5 py-1.5 text-xs font-semibold text-primary-700">
              <ShieldCheck size={14} /> Verified Employers
            </span>
            <h1 className="mt-5 text-h1m font-bold tracking-tight text-textp md:text-h1">
              India's Trusted Job &amp; Career Network
            </h1>
            <p className="mt-5 max-w-lg text-[17px] leading-relaxed text-texts">
              Find genuine jobs, internships, remote work, and gig opportunities while building your professional presence.
            </p>

            <form onSubmit={handleSearch} className="mt-8 rounded-card border border-borderc bg-white p-3 shadow-soft">
              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="flex-1">
                  <Input icon={Search} value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder="Job title, keyword, or company" />
                </div>
                <div className="flex-1">
                  <Input icon={MapPin} value={location} onChange={(e) => setLocation(e.target.value)} placeholder="City or 'Remote'" />
                </div>
                <Button type="submit" size="md" icon={Search}>Search</Button>
              </div>
            </form>

            <div className="mt-4 flex flex-wrap gap-2">
              {quickTags.map((tag) => (
                <Link
                  key={tag}
                  to={`/jobs?q=${encodeURIComponent(tag)}`}
                  className="rounded-pill border border-borderc bg-white px-3.5 py-1.5 text-xs font-medium text-texts transition-colors hover:border-primary hover:text-primary"
                >
                  {tag}
                </Link>
              ))}
            </div>
          </div>

          <div className="relative hidden lg:block" aria-hidden="true">
            <HeroTracker />
          </div>
        </div>
      </section>

      {/* TRUST STRIP */}
      <section className="border-y border-borderc bg-white py-10">
        {trust ? (
          <div className="container-app grid grid-cols-2 gap-8 text-center md:grid-cols-4">
            {trust.map(([num, label]) => (
              <div key={label}>
                <p className="text-3xl font-extrabold text-primary">{num}</p>
                <p className="mt-1 text-sm text-texts">{label}</p>
              </div>
            ))}
          </div>
        ) : (
          <div className="container-app grid grid-cols-2 gap-6 md:grid-cols-4">
            {[
              [Gift, "Free for job seekers", "Search, apply and track — no fees, ever."],
              [BadgeCheck, "Employers reviewed", "Our team verifies companies and moderates posts."],
              [Briefcase, "Every kind of work", "Full-time, internships, remote and gig jobs."],
              [CalendarCheck, "Live application status", "See when you're shortlisted or invited to interview."],
            ].map(([Icon, title, desc]) => (
              <div key={title} className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary"><Icon size={18} /></span>
                <div>
                  <p className="text-sm font-semibold text-textp">{title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-texts">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* FEATURED COMPANIES */}
      <Section title="Featured Companies" subtitle="Employers hiring on JobPakdo" link="/companies">
        {companies.loading && !companies.data ? (
          <CardSkeletons count={6} className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-6" itemClass="h-44" />
        ) : companies.data?.length ? (
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-6">
            {companies.data.map((c) => <CompanyCard key={c.id} company={c} />)}
          </div>
        ) : (
          <p className="text-sm text-texts">Companies will appear here as employers join.</p>
        )}
      </Section>

      {/* TRENDING JOBS */}
      <Section title="Latest Jobs" subtitle="Fresh opportunities from employers on JobPakdo" link="/jobs" tone="bg">
        {jobs.loading && !jobs.data ? (
          <CardSkeletons count={6} className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" itemClass="h-56" />
        ) : jobs.data?.length ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {jobs.data.map((j) => <JobCard key={j.id} job={j} />)}
          </div>
        ) : (
          <p className="text-sm text-texts">New jobs are added every day — check back soon.</p>
        )}
      </Section>

      {/* FEED PREVIEW */}
      <Section title="From the Professional Feed" subtitle="Updates from your network" link="/feed">
        <div className="mx-auto grid max-w-2xl gap-5">
          {feed.loading && !feed.data ? <CardSkeletons count={2} className="grid gap-5" itemClass="h-40" /> : (feed.data || []).map((p) => <FeedCard key={p.id} post={p} />)}
        </div>
      </Section>

      {/* CAREER CATEGORIES */}
      <Section title="Explore Career Categories" tone="bg">
        <div className="grid grid-cols-3 gap-4 sm:grid-cols-4 lg:grid-cols-9">
          {categories.map(({ label: cat, value }) => {
            const Icon = categoryIcons[cat];
            const count = st?.categories?.[value];
            return (
              <Link
                key={cat}
                to={`/jobs?category=${encodeURIComponent(value)}`}
                className="flex flex-col items-center gap-2.5 rounded-card border border-borderc bg-white p-4 text-center transition-all hover:-translate-y-0.5 hover:border-primary hover:shadow-soft"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-50 text-primary">
                  <Icon size={20} />
                </span>
                <span className="text-xs font-medium text-textp">{cat}</span>
                {count ? <span className="-mt-1.5 text-[11px] text-texts">{count} jobs</span> : null}
              </Link>
            );
          })}
        </div>
      </Section>

      {/* PREMIUM */}
      <section className="py-16 md:py-20">
        <div className="container-app">
          <div className="rounded-card border border-borderc bg-gradient-to-br from-primary-50 to-white p-8 md:p-12">
            <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-pill bg-accent/10 px-3.5 py-1.5 text-xs font-semibold text-accent">
                  Premium Membership
                </span>
                <h2 className="mt-4 text-h2m font-semibold text-textp md:text-h2">Get hired faster with Premium</h2>
                <p className="mt-3 max-w-md text-[15px] text-texts">
                  Unlock early access, deeper filters, and priority visibility to recruiters.
                </p>
                <Button as={Link} to="/pricing" size="lg" className="mt-6" icon={ArrowRight} iconPosition="right">
                  Start Premium
                </Button>
              </div>
              <div className="grid grid-cols-2 gap-4">
                {[
                  ["Free", ["Search & apply to jobs", "Basic profile", "5 saved jobs", "Standard alerts"], false],
                  ["Premium", ["Early access jobs", "Advanced filters", "Unlimited saved jobs", "Priority alerts", "Premium badge"], true],
                ].map(([plan, feats, highlight]) => (
                  <div
                    key={plan}
                    className={`rounded-card border p-5 ${highlight ? "border-primary bg-white shadow-soft" : "border-borderc bg-white/70"}`}
                  >
                    <p className={`text-sm font-bold ${highlight ? "text-primary" : "text-textp"}`}>{plan}</p>
                    <ul className="mt-3 space-y-2.5">
                      {feats.map((f) => (
                        <li key={f} className="flex items-start gap-2 text-[13px] text-texts">
                          <Check size={14} className={`mt-0.5 shrink-0 ${highlight ? "text-primary" : "text-emerald-500"}`} /> {f}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <Section title="How JobPakdo works" subtitle="Simple for candidates, fast for recruiters" tone="bg">
        <div className="grid gap-6 md:grid-cols-2">
          <HowItWorks
            heading="For job seekers"
            cta={["Create free profile", "/register"]}
            steps={[
              [UserPlus, "Create your profile", "Add your skills, experience and education in a few minutes."],
              [FileText, "Upload your resume", "Choose whether recruiters can find you in candidate search."],
              [Send, "Apply in one click", "Track every application — shortlist, interview and offer — live."],
            ]}
          />
          <HowItWorks
            heading="For employers"
            cta={["Start hiring", "/register"]}
            steps={[
              [Building2, "Set up your company page", "Logo, cover, about — your employer brand in one place."],
              [Briefcase, "Post a job", "Reach seekers whose skills match, by email as soon as it goes live."],
              [CalendarCheck, "Shortlist and interview", "Move candidates through your pipeline and schedule interviews."],
            ]}
          />
        </div>
      </Section>

      <div className="container-app"><AdSlot placement="home" className="mx-auto max-w-4xl" /></div>

      {/* FAQ */}
      <Section title="Frequently asked questions">
        <div className="mx-auto max-w-2xl">
          {faqs.data?.length ? <Accordion items={faqs.data} /> : <CardSkeletons count={3} className="space-y-3" itemClass="h-14" />}
        </div>
      </Section>

      {/* NEWSLETTER */}
      <section className="py-16 md:py-20">
        <div className="container-app">
          <div className="flex flex-col items-center gap-5 rounded-card bg-primary px-6 py-12 text-center md:px-16">
            <h2 className="text-h2m font-semibold text-white md:text-h2">Stay ahead in your career</h2>
            <p className="max-w-md text-[15px] text-primary-100">
              Get curated jobs, career tips, and platform updates straight to your inbox.
            </p>
            <form onSubmit={handleSubscribe} className="flex w-full max-w-md flex-col gap-2 sm:flex-row">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                className="flex-1 rounded-input border-0 px-4 py-3 text-[15px] outline-none focus:shadow-focus"
              />
              <Button type="submit" variant="accent" size="md" loading={subscribing}>Subscribe</Button>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}

function HowItWorks({ heading, steps, cta }) {
  return (
    <div className="rounded-card border border-borderc bg-bg p-6">
      <h3 className="text-base font-semibold text-textp">{heading}</h3>
      <ol className="mt-5 space-y-5">
        {steps.map(([Icon, title, desc], i) => (
          <li key={title} className="flex gap-4">
            <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-primary shadow-softer">
              <Icon size={18} />
              <span className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-white">{i + 1}</span>
            </span>
            <div>
              <p className="text-sm font-semibold text-textp">{title}</p>
              <p className="mt-0.5 text-sm text-texts">{desc}</p>
            </div>
          </li>
        ))}
      </ol>
      <Button as={Link} to={cta[1]} variant="secondary" size="sm" className="mt-6" icon={ArrowRight} iconPosition="right">{cta[0]}</Button>
    </div>
  );
}

/** Illustration of the product's own application tracker (not real data). */
function HeroTracker() {
  const steps = [
    ["Applied", "Your profile and resume were shared", true],
    ["Under review", "The employer opened your application", true],
    ["Interview scheduled", "Added to your interview reminders", true],
    ["Offer", "You'll be notified instantly", false],
  ];
  return (
    <div className="relative">
      <div className="rounded-card border border-borderc bg-white p-6 shadow-lift">
        <div className="flex items-center gap-3 border-b border-borderc pb-4">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-50 text-primary"><Briefcase size={20} /></span>
          <div>
            <p className="text-sm font-semibold text-textp">Your application</p>
            <p className="text-xs text-texts">Track every step, live</p>
          </div>
          <span className="ml-auto rounded-pill bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">Interview</span>
        </div>
        <ol className="mt-5 space-y-5">
          {steps.map(([title, desc, done], i) => (
            <li key={title} className="relative flex gap-4">
              {i < steps.length - 1 && <span className={`absolute left-[15px] top-8 h-[calc(100%-4px)] w-0.5 ${done && steps[i + 1][2] ? "bg-primary" : "bg-borderc"}`} />}
              <span className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 ${done ? "border-primary bg-primary text-white" : "border-borderc bg-white text-texts"}`}>
                {done ? <Check size={15} strokeWidth={3} /> : <span className="h-2 w-2 rounded-full bg-borderc" />}
              </span>
              <div>
                <p className={`text-sm font-semibold ${done ? "text-textp" : "text-texts"}`}>{title}</p>
                <p className="text-xs text-texts">{desc}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
      <div className="absolute -left-8 -bottom-6 flex items-center gap-3 rounded-2xl border border-borderc bg-white p-3.5 shadow-lift">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-50 text-emerald-600"><BadgeCheck size={18} /></span>
        <div>
          <p className="text-sm font-semibold text-textp">Verified employers</p>
          <p className="text-xs text-texts">Reviewed by our team</p>
        </div>
      </div>
    </div>
  );
}

function Section({ title, subtitle, link, tone, children }) {
  return (
    <section className={`py-14 md:py-16 ${tone === "bg" ? "bg-white" : ""}`}>
      <div className="container-app">
        <div className="mb-8 flex items-end justify-between">
          <div>
            <h2 className="text-h3m font-semibold text-textp md:text-h3">{title}</h2>
            {subtitle && <p className="mt-1 text-sm text-texts">{subtitle}</p>}
          </div>
          {link && (
            <Link to={link} className="hidden shrink-0 items-center gap-1 text-sm font-semibold text-primary hover:text-primary-dark sm:flex">
              View all <ArrowRight size={15} />
            </Link>
          )}
        </div>
        {children}
      </div>
    </section>
  );
}
