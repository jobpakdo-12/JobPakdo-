import React from "react";
import { isAdminRole } from "../lib/format";
import { MapPin, Mail, Phone, Edit3, FileText, Upload, ExternalLink, Download, MessageSquare, UserX } from "lucide-react";
import { Link, Navigate, useParams } from "react-router-dom";
import Button from "../components/ui/Button";
import { Avatar } from "../components/ui/Avatar";
import PremiumBadge from "../components/ui/PremiumBadge";
import { useSeo } from "../hooks/useSeo";
import { Badge, EmptyState } from "../components/ui/Misc";
import { PageLoader, ErrorState } from "../components/ui/State";
import { useApi } from "../hooks/useApi";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { useStartConversation } from "../hooks/useJobActions";
import { api } from "../lib/api";

export default function CandidateProfile() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const startConversation = useStartConversation();
  const isMeAlias = id === "me";
  const { data: p, loading, error, reload } = useApi(isMeAlias ? null : `/candidates/${id}`, null, { keepPrevious: false });
  useSeo({ title: p ? `${p.name} — ${p.headline || "Profile"}` : "Profile", noindex: true });

  if (isMeAlias) {
    return <Navigate to={user?.role === "seeker" ? `/profile/${user.id}` : "/"} replace />;
  }
  if (loading && !p) return <PageLoader />;
  if (error) {
    return (
      <div className="container-app py-16">
        {error.status === 404 ? (
          <EmptyState icon={UserX} title="Profile not found" description="This member's profile isn't available." />
        ) : (
          <ErrorState error={error} onRetry={reload} />
        )}
      </div>
    );
  }
  if (!p) return null;

  const isSelf = user?.id === p.id;
  const canDownload = p.resume && (isSelf || user?.role === "employer" || isAdminRole(user?.role));

  const downloadResume = async () => {
    try {
      await api.download(isSelf ? "/resume/download" : `/candidates/${p.id}/resume`, p.resume.file_name);
    } catch (e) {
      toast(e.message, "error");
    }
  };

  return (
    <div className="container-app py-8">
      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        <div>
          {/* Header */}
          <div className="rounded-card border border-borderc bg-white p-6 shadow-softer">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-start gap-4">
                <Avatar src={p.avatar_url} name={p.name} className="h-20 w-20 rounded-full" textClassName="text-xl" />
                <div>
                  <h1 className="flex flex-wrap items-center gap-2 text-h3m font-semibold text-textp">{p.name} {p.is_premium && <PremiumBadge />}</h1>
                  <p className="text-[15px] text-texts">{p.headline || "Job Seeker"}</p>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-texts">
                    {p.city && <span className="flex items-center gap-1"><MapPin size={13} /> {p.city}</span>}
                    {p.email && <a href={`mailto:${p.email}`} className="flex items-center gap-1 hover:text-primary"><Mail size={13} /> {p.email}</a>}
                    {p.phone && <a href={`tel:${p.phone}`} className="flex items-center gap-1 hover:text-primary"><Phone size={13} /> {p.phone}</a>}
                  </div>
                </div>
              </div>
              {isSelf ? (
                <Button as={Link} to="/seeker/settings?tab=Profile" variant="secondary" size="sm" icon={Edit3}>Edit Profile</Button>
              ) : !isAdminRole(user?.role) ? (
                <Button size="sm" icon={MessageSquare} onClick={() => startConversation(p.id)}>Message</Button>
              ) : null}
            </div>

            {isSelf && (
              <div className="mt-5 border-t border-borderc pt-4">
                <div className="flex items-center justify-between text-xs font-medium text-texts">
                  <span>Profile completion</span><span className="text-primary">{p.profile_completion}%</span>
                </div>
                <div className="mt-2 h-2 w-full rounded-pill bg-slate-100">
                  <div className="h-2 rounded-pill bg-primary transition-all" style={{ width: `${p.profile_completion}%` }} />
                </div>
              </div>
            )}
          </div>

          <ProfileSection title="About" empty={!p.about} isSelf={isSelf}>
            <p className="whitespace-pre-line text-[15px] leading-relaxed text-texts">{p.about}</p>
          </ProfileSection>

          <ProfileSection title="Skills" empty={!p.skills.length} isSelf={isSelf}>
            <div className="flex flex-wrap gap-2">
              {p.skills.map((s) => <Badge key={s} tone="primary">{s}</Badge>)}
            </div>
          </ProfileSection>

          <ProfileSection title="Experience" empty={!p.experience.length} isSelf={isSelf} emptyText={p.experience_level === "fresher" ? "Fresher — looking for a first opportunity." : undefined}>
            <div className="space-y-6">
              {p.experience.map((e, i) => (
                <div key={i} className="flex gap-4">
                  <div className="mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 font-bold text-primary">
                    {(e.company || "?")[0]}
                  </div>
                  <div>
                    <p className="text-[15px] font-semibold text-textp">{e.role}</p>
                    <p className="text-sm text-texts">{e.company}{e.period ? ` · ${e.period}` : ""}</p>
                    {e.desc && <p className="mt-1 text-sm text-texts">{e.desc}</p>}
                  </div>
                </div>
              ))}
            </div>
          </ProfileSection>

          <ProfileSection title="Education" empty={!p.education.length} isSelf={isSelf}>
            <div className="space-y-4">
              {p.education.map((e, i) => (
                <div key={i}>
                  <p className="text-[15px] font-semibold text-textp">{e.school}</p>
                  <p className="text-sm text-texts">{[e.degree, e.period].filter(Boolean).join(" · ")}</p>
                </div>
              ))}
            </div>
          </ProfileSection>

          <ProfileSection title="Certifications" empty={!p.certifications.length} isSelf={isSelf}>
            <ul className="list-disc space-y-1.5 pl-5 text-sm text-texts">
              {p.certifications.map((c, i) => <li key={i}>{c}</li>)}
            </ul>
          </ProfileSection>

          <ProfileSection title="Projects" empty={!p.projects.length} isSelf={isSelf}>
            <div className="space-y-3">
              {p.projects.map((pr, i) => {
                const inner = (
                  <>
                    <div>
                      <p className="text-sm font-semibold text-textp">{pr.title}</p>
                      {pr.desc && <p className="text-xs text-texts">{pr.desc}</p>}
                    </div>
                    {pr.url && <ExternalLink size={16} className="shrink-0 text-texts" />}
                  </>
                );
                return pr.url ? (
                  <a key={i} href={pr.url} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between gap-3 rounded-xl border border-borderc p-4 transition-colors hover:border-primary">{inner}</a>
                ) : (
                  <div key={i} className="flex items-center justify-between gap-3 rounded-xl border border-borderc p-4">{inner}</div>
                );
              })}
            </div>
          </ProfileSection>

          <ProfileSection title="Languages" empty={!p.languages.length} isSelf={isSelf}>
            <div className="flex flex-wrap gap-2">
              {p.languages.map((l) => <Badge key={l} tone="neutral">{l}</Badge>)}
            </div>
          </ProfileSection>
        </div>

        {/* Sidebar */}
        <aside className="space-y-5">
          <div className="rounded-card border border-borderc bg-white p-5 shadow-softer">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-textp"><FileText size={16} className="text-primary" /> Resume</h3>
            {p.resume ? (
              <p className="mt-2 text-xs text-texts">{p.resume.file_name} · Updated {p.resume.updated}</p>
            ) : (
              <p className="mt-2 text-xs text-texts">{isSelf ? "No resume uploaded yet." : "Resume not shared."}</p>
            )}
            {canDownload && <Button variant="secondary" size="sm" fullWidth className="mt-4" icon={Download} onClick={downloadResume}>Download Resume</Button>}
            {isSelf && <Button as={Link} to="/seeker/resume" variant="secondary" size="sm" fullWidth className="mt-2" icon={Upload}>Upload New Resume</Button>}
          </div>
          {p.links.length > 0 && (
            <div className="rounded-card border border-borderc bg-white p-5 shadow-softer">
              <h3 className="text-sm font-semibold text-textp">Portfolio Links</h3>
              <ul className="mt-3 space-y-2 text-sm text-primary">
                {p.links.map((l) => (
                  <li key={l} className="truncate"><a href={l} target="_blank" rel="noopener noreferrer" className="hover:underline">{l.replace(/^https?:\/\//, "")}</a></li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

function ProfileSection({ title, children, empty, isSelf, emptyText }) {
  if (empty && !isSelf && !emptyText) return null;
  return (
    <div className="mt-6 rounded-card border border-borderc bg-white p-6 shadow-softer">
      <h3 className="mb-3 text-base font-semibold text-textp">{title}</h3>
      {empty ? (
        <p className="text-sm text-texts">
          {emptyText || "Nothing added yet."}{" "}
          {isSelf && !emptyText && <Link to="/seeker/settings?tab=Profile" className="font-semibold text-primary hover:underline">Add {title.toLowerCase()}</Link>}
        </p>
      ) : children}
    </div>
  );
}
