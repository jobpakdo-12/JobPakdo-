import React, { useState } from "react";
import { isAdminRole } from "../lib/format";
import { useParams, Link } from "react-router-dom";
import { MapPin, Wallet, Briefcase, Clock, Share2, Flag, BadgeCheck, Bookmark, BookmarkCheck, CheckCircle2, Eye, Users, Crown } from "lucide-react";
import AdSlot from "../components/AdSlot";
import { useSeo } from "../hooks/useSeo";
import Button from "../components/ui/Button";
import { Badge, Modal, EmptyState } from "../components/ui/Misc";
import { Checkbox, Textarea } from "../components/ui/Form";
import { CompanyLogo, Avatar } from "../components/ui/Avatar";
import { PageLoader, ErrorState } from "../components/ui/State";
import JobCard from "../components/cards/JobCard";
import { useToast } from "../context/ToastContext";
import { useAuth } from "../context/AuthContext";
import { useApi } from "../hooks/useApi";
import { useSaveJob, useFollowCompany, useRequireLogin, useStartConversation } from "../hooks/useJobActions";
import { api } from "../lib/api";

export default function JobDetail() {
  const { id } = useParams();
  const { data, loading, error, reload } = useApi(`/jobs/${id}`, null, { keepPrevious: false });

  if (loading && !data) return <PageLoader />;
  if (error) {
    return (
      <div className="container-app py-16">
        {error.data?.code === "early_access" ? (
          <EmptyState
            icon={Crown}
            title="Premium early access"
            description={error.message}
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Button as={Link} to="/pricing" size="sm">See Premium</Button>
                <Button as={Link} to="/jobs" variant="secondary" size="sm">Browse other jobs</Button>
              </div>
            }
          />
        ) : error.status === 404 ? (
          <EmptyState icon={Briefcase} title="This job is no longer available" description="It may have been filled or removed by the employer." action={<Button as={Link} to="/jobs" size="sm">Browse other jobs</Button>} />
        ) : (
          <ErrorState error={error} onRetry={reload} />
        )}
      </div>
    );
  }
  if (!data) return null;
  return <JobDetailView key={data.job.id} job={data.job} company={data.company} similar={data.similar} isClosed={data.is_closed} />;
}

function JobDetailView({ job, company, similar, isClosed }) {
  const [saved, toggleSave] = useSaveJob(job);
  const [following, toggleFollow, followBusy] = useFollowCompany(company ? { id: company.id, is_following: company.is_following } : null);
  const [applyOpen, setApplyOpen] = useState(false);
  const [applied, setApplied] = useState(!!job.has_applied);
  const [coverLetter, setCoverLetter] = useState("");
  const [applying, setApplying] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reason, setReason] = useState("Suspicious or fake job");
  const toast = useToast();
  const { user, setUser } = useAuth();
  const requireLogin = useRequireLogin();
  const startConversation = useStartConversation();
  const [feedbackContact, setFeedbackContact] = useState(user?.notification_prefs?.feedback_contact ?? false);

  useSeo({
    title: `${job.title} at ${job.company}`,
    description: `${job.title} — ${job.type}, ${job.location}${job.salary && job.salary !== "Not disclosed" ? `, ${job.salary}` : ""}. ${job.description}`,
    image: company?.logo_url,
    jsonLd: isClosed ? null : jobPostingSchema(job, company),
  });

  const isOwner = user && job.recruiter && user.id === job.recruiter.id;
  const canApply = !user || user.role === "seeker";

  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: job.title, text: `${job.title} at ${job.company}`, url });
      else {
        await navigator.clipboard.writeText(url);
        toast("Link copied to clipboard");
      }
    } catch { /* cancelled */ }
  };

  const openApply = () => {
    if (!requireLogin("Log in to apply for this job")) return;
    if (user.role !== "seeker") {
      toast("Only job seeker accounts can apply to jobs", "info");
      return;
    }
    if (!user.resume) {
      toast("Upload your resume first — it's shared with the employer when you apply", "info");
    }
    setFeedbackContact(user.notification_prefs?.feedback_contact ?? false);
    setApplyOpen(true);
  };

  const confirmApply = async () => {
    if (applying || !user?.resume || isClosed) return;
    setApplying(true);
    try {
      const res = await api.post("/applications", {
        job_id: job.id,
        cover_letter: coverLetter.trim() || null,
        feedback_contact: feedbackContact,
      });
      setUser((current) => current?.id === user.id
        ? { ...current, notification_prefs: { ...current.notification_prefs, feedback_contact: feedbackContact } }
        : current);
      setApplied(true);
      setApplyOpen(false);
      toast(res.message || "Application submitted successfully!");
    } catch (e) {
      if (e.status === 409) {
        setApplied(true);
        setApplyOpen(false);
      }
      toast(e.message, "error");
    } finally {
      setApplying(false);
    }
  };

  const submitReport = async () => {
    try {
      const res = await api.post(`/jobs/${job.id}/report`, { reason });
      toast(res.message, "info");
      setReportOpen(false);
    } catch (e) {
      toast(e.message, "error");
    }
  };

  const openReport = () => {
    if (!requireLogin("Log in to report a job")) return;
    setReportOpen(true);
  };

  const ApplyBlock = () => {
    if (isOwner) {
      return <Button as={Link} to="/employer/jobs" size="lg" fullWidth variant="secondary">Manage this job</Button>;
    }
    if (applied) {
      return (
        <div className="flex items-center gap-2 rounded-card border border-emerald-200 bg-emerald-50 p-4 text-emerald-700">
          <CheckCircle2 size={18} /> <span className="text-sm font-semibold">Application submitted</span>
          <Link to="/seeker/applied" className="ml-auto text-xs font-semibold underline">Track</Link>
        </div>
      );
    }
    if (isClosed) return <Button size="lg" fullWidth variant="secondary" disabled>No longer accepting applications</Button>;
    if (!canApply) return null;
    return <Button size="lg" fullWidth onClick={openApply}>Apply Now</Button>;
  };

  const list = (items) => (
    <ul className="list-disc space-y-2 pl-5">
      {items.map((x, i) => <li key={i}>{x}</li>)}
    </ul>
  );

  return (
    <div className="container-app py-8 pb-28 lg:pb-8">
      <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
        <div>
          {/* Header card */}
          <div className="rounded-card border border-borderc bg-white p-6 shadow-softer">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-start gap-4">
                {job.company_logo ? (
                  <Avatar src={job.company_logo} name={job.company} className="h-16 w-16 rounded-2xl border border-borderc" />
                ) : (
                  <CompanyLogo name={job.company} className="h-16 w-16 rounded-2xl border border-borderc" textClassName="text-xl" />
                )}
                <div>
                  <h1 className="text-h3m font-semibold text-textp md:text-h3">{job.title}</h1>
                  <p className="mt-1 flex items-center gap-1 text-[15px] text-texts">
                    {company ? <Link to={`/companies/${company.id}`} className="hover:text-primary">{job.company}</Link> : job.company}
                    {job.company_verified && <BadgeCheck size={15} className="text-primary" aria-label="Verified employer" />}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-[13px] text-texts">
                    <span className="flex items-center gap-1"><MapPin size={13} /> {job.location}</span>
                    <span className="flex items-center gap-1"><Wallet size={13} /> {job.salary}</span>
                    <span className="flex items-center gap-1"><Briefcase size={13} /> {job.experience}</span>
                    <span className="flex items-center gap-1"><Clock size={13} /> Posted {job.posted}</span>
                    {user?.role === "super_admin" && job.views != null && <span className="flex items-center gap-1"><Eye size={13} /> {job.views} views</span>}
                  </div>
                </div>
              </div>
              <div className="hidden shrink-0 gap-2 sm:flex">
                {canApply && (
                  <Button variant="secondary" size="md" icon={saved ? BookmarkCheck : Bookmark} onClick={toggleSave}>
                    {saved ? "Saved" : "Save"}
                  </Button>
                )}
                <Button variant="ghost" size="md" icon={Share2} onClick={share}>Share</Button>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <Badge tone="primary">{job.type}</Badge>
              {job.category && <Badge tone="neutral">{job.category}</Badge>}
              {job.remote && <Badge tone="success">Remote</Badge>}
              {job.featured && <Badge tone="accent">Featured</Badge>}
              {isClosed && <Badge tone="danger">{job.status}</Badge>}
            </div>
          </div>

          {/* Content sections */}
          <div className="mt-6 space-y-8 rounded-card border border-borderc bg-white p-6 shadow-softer">
            <DetailSection title="Job Description">
              <p className="whitespace-pre-line">{job.description}</p>
            </DetailSection>
            {job.responsibilities?.length > 0 && <DetailSection title="Responsibilities">{list(job.responsibilities)}</DetailSection>}
            {job.requirements?.length > 0 && <DetailSection title="Requirements">{list(job.requirements)}</DetailSection>}
            {job.skills?.length > 0 && (
              <DetailSection title="Skills">
                <div className="flex flex-wrap gap-2">
                  {job.skills.map((s) => <Badge key={s} tone="neutral">{s}</Badge>)}
                </div>
              </DetailSection>
            )}
            {job.benefits?.length > 0 && <DetailSection title="Benefits">{list(job.benefits)}</DetailSection>}
            {company?.about && (
              <DetailSection title="Company Overview">
                <p className="whitespace-pre-line">{company.about}</p>
              </DetailSection>
            )}
          </div>

          {/* Recruiter card */}
          {job.recruiter && !isOwner && (
            <div className="mt-6 flex items-center gap-4 rounded-card border border-borderc bg-white p-5 shadow-softer">
              <Avatar src={job.recruiter.avatar_url} name={job.recruiter.name} className="h-12 w-12 rounded-full" />
              <div>
                <p className="text-sm font-semibold text-textp">{job.recruiter.name}</p>
                <p className="text-xs text-texts">{job.recruiter.headline || `Recruiter, ${job.company}`}</p>
              </div>
              {!isAdminRole(user?.role) && (
                <Button variant="secondary" size="sm" className="ml-auto" onClick={() => startConversation(job.recruiter.id)}>Message</Button>
              )}
            </div>
          )}

          {/* Similar jobs */}
          {similar?.length > 0 && (
            <div className="mt-10">
              <h3 className="mb-4 text-h3m font-semibold text-textp">Similar Jobs</h3>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {similar.map((j) => <JobCard key={j.id} job={j} />)}
              </div>
            </div>
          )}
        </div>

        {/* Right sidebar */}
        <aside className="hidden lg:block">
          <div className="sticky top-24 space-y-5">
            {company && (
              <div className="rounded-card border border-borderc bg-white p-5 text-center shadow-softer">
                {company.logo_url ? (
                  <Avatar src={company.logo_url} name={company.name} className="mx-auto h-14 w-14 rounded-xl border border-borderc" />
                ) : (
                  <CompanyLogo name={company.name} className="mx-auto h-14 w-14 rounded-xl border border-borderc" textClassName="text-lg" />
                )}
                <Link to={`/companies/${company.id}`} className="mt-3 block text-[15px] font-semibold text-textp hover:text-primary">{company.name}</Link>
                <p className="text-xs text-texts">{company.industry}</p>
                <p className="mt-3 flex items-center justify-center gap-1 text-sm font-medium text-texts"><Users size={14} /> {company.openJobs} open job{company.openJobs === 1 ? "" : "s"}</p>
                {!isOwner && (
                  <Button variant={following ? "primary" : "secondary"} size="sm" fullWidth className="mt-4" onClick={toggleFollow} loading={followBusy}>
                    {following ? "Following" : "Follow Company"}
                  </Button>
                )}
              </div>
            )}

            <ApplyBlock />

            <AdSlot placement="sidebar" />

            {!isOwner && (
              <button onClick={openReport} className="flex w-full items-center justify-center gap-1.5 text-xs font-medium text-texts hover:text-red-500">
                <Flag size={13} /> Report this job
              </button>
            )}
          </div>
        </aside>
      </div>

      {/* sticky mobile apply bar */}
      <div className="fixed inset-x-0 bottom-16 z-30 border-t border-borderc bg-white p-3 lg:hidden">
        <div className="flex gap-2">
          {canApply && <Button variant="secondary" size="md" icon={saved ? BookmarkCheck : Bookmark} onClick={toggleSave} aria-label="Save job" />}
          <div className="flex-1"><ApplyBlock /></div>
        </div>
      </div>

      <Modal
        open={applyOpen}
        onClose={() => setApplyOpen(false)}
        title={`Apply to ${job.title}`}
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setApplyOpen(false)}>Cancel</Button>
            <Button size="sm" onClick={confirmApply} loading={applying} disabled={!user?.resume}>Confirm & Apply</Button>
          </>
        }
      >
        <p className="text-sm text-texts">
          Your profile and resume will be shared with <strong className="text-textp">{job.company}</strong> for the
          <strong className="text-textp"> {job.title}</strong> role. You can track the status from your dashboard afterwards.
        </p>
        {user?.resume ? (
          <p className="mt-3 rounded-xl bg-bg px-3 py-2 text-xs text-texts">Resume: <strong className="text-textp">{user.resume.file_name}</strong></p>
        ) : (
          <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-700">
            You haven't uploaded a resume yet. <Link to={`/seeker/resume?next=${encodeURIComponent(`/jobs/${job.id}`)}`} className="font-semibold underline">Upload it now</Link>, then come back to apply.
          </div>
        )}
        <div className="mt-4">
          <label htmlFor="cover" className="mb-1.5 block text-sm font-medium text-textp">Cover note <span className="font-normal text-texts">(optional)</span></label>
          <Textarea id="cover" rows={4} maxLength={3000} value={coverLetter} onChange={(e) => setCoverLetter(e.target.value)} placeholder="Why are you a great fit for this role?" />
        </div>
        <div className="mt-4">
          <Checkbox label="JobPakdo can email me for feedback on the application experience" checked={feedbackContact} onChange={setFeedbackContact} disabled={applying} />
        </div>
      </Modal>

      <Modal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        title="Report this job"
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setReportOpen(false)}>Cancel</Button>
            <Button variant="danger" size="sm" onClick={submitReport}>Submit report</Button>
          </>
        }
      >
        <div className="space-y-2.5">
          {["Suspicious or fake job", "Asks for payment / fees", "Misleading salary or details", "Inappropriate content", "Job is already filled"].map((r) => (
            <label key={r} className="flex cursor-pointer items-center gap-2.5 text-sm text-textp">
              <input type="radio" name="reason" checked={reason === r} onChange={() => setReason(r)} className="accent-primary" /> {r}
            </label>
          ))}
        </div>
      </Modal>
    </div>
  );
}

/** Google for Jobs structured data (https://developers.google.com/search/docs/appearance/structured-data/job-posting). */
function jobPostingSchema(job, company) {
  const typeMap = { "Full-time": "FULL_TIME", "Part-time": "PART_TIME", Internship: "INTERN", Contract: "CONTRACTOR", Gig: "TEMPORARY" };
  const html = [
    `<p>${escapeHtml(job.description)}</p>`,
    job.responsibilities?.length ? `<p><strong>Responsibilities</strong></p><ul>${job.responsibilities.map((r) => `<li>${escapeHtml(r)}</li>`).join("")}</ul>` : "",
    job.requirements?.length ? `<p><strong>Requirements</strong></p><ul>${job.requirements.map((r) => `<li>${escapeHtml(r)}</li>`).join("")}</ul>` : "",
  ].join("");
  const posted = job.posted_at ? new Date(job.posted_at) : new Date();
  const validThrough = job.expires_at || new Date(posted.getTime() + 60 * 864e5).toISOString();
  const schema = {
    "@context": "https://schema.org/",
    "@type": "JobPosting",
    title: job.title,
    description: html,
    datePosted: posted.toISOString(),
    validThrough,
    employmentType: typeMap[job.type] || "OTHER",
    hiringOrganization: { "@type": "Organization", name: job.company, ...(company?.logo_url ? { logo: company.logo_url } : {}) },
    identifier: { "@type": "PropertyValue", name: "JobPakdo", value: String(job.id) },
    directApply: true,
  };
  if (job.remote) {
    schema.jobLocationType = "TELECOMMUTE";
    schema.applicantLocationRequirements = { "@type": "Country", name: "India" };
  }
  if (!job.remote || job.location.toLowerCase() !== "remote") {
    schema.jobLocation = { "@type": "Place", address: { "@type": "PostalAddress", addressLocality: job.location, addressCountry: "IN" } };
  }
  if (job.skills?.length) schema.skills = job.skills.join(", ");
  return schema;
}

function escapeHtml(s) {
  return String(s || "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}

function DetailSection({ title, children }) {
  return (
    <div>
      <h3 className="mb-2.5 text-base font-semibold text-textp">{title}</h3>
      <div className="text-[15px] leading-relaxed text-texts">{children}</div>
    </div>
  );
}
