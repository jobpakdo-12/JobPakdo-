import React, { useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { FileText, Upload, Download, Trash2 } from "lucide-react";
import DashboardShell from "../components/DashboardShell";
import { seekerNav } from "./seekerNav";
import Button from "../components/ui/Button";
import { Checkbox } from "../components/ui/Form";
import { AsyncBlock, CardSkeletons } from "../components/ui/State";
import { useToast } from "../context/ToastContext";
import { useAuth } from "../context/AuthContext";
import { useApi } from "../hooks/useApi";
import { jobReturnPath } from "../lib/format";
import { api } from "../lib/api";

const MAX_MB = 5;

export default function SeekerResume() {
  const { data, loading, error, reload, setData } = useApi("/resume");
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef(null);
  const toast = useToast();
  const { refreshUser } = useAuth();
  const [params] = useSearchParams();
  const jobPath = jobReturnPath(params.get("next"));
  const resume = data?.resume;
  const pc = data?.profile_completion;

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!/\.(pdf|docx?)$/i.test(file.name)) return toast("Please upload a PDF or Word document", "error");
    if (file.size > MAX_MB * 1024 * 1024) return toast(`File must be under ${MAX_MB} MB`, "error");

    setUploading(true);
    try {
      const res = await api.post("/resume", { resume: file });
      setData(res.data);
      await refreshUser();
      toast(res.message);
    } catch (err) {
      toast(err.field?.("resume") || err.message, "error");
    } finally {
      setUploading(false);
    }
  };

  const removeResume = async () => {
    if (!window.confirm("Delete your resume? You won't be able to apply to jobs until you upload a new one.")) return;
    try {
      const res = await api.delete(`/resume/${resume.id}`);
      setData((d) => ({ ...d, resume: null, profile_completion: res.data.profile_completion }));
      refreshUser();
      toast("Resume removed", "info");
    } catch (err) {
      toast(err.message, "error");
    }
  };

  const toggleVisible = async (v) => {
    setData((d) => ({ ...d, resume: { ...d.resume, visible: v } }));
    try {
      const res = await api.patch("/resume/visibility", { visible: v });
      toast(res.message, "info");
    } catch (err) {
      setData((d) => ({ ...d, resume: { ...d.resume, visible: !v } }));
      toast(err.message, "error");
    }
  };

  const download = async () => {
    try {
      await api.download("/resume/download", resume.file_name);
    } catch (err) {
      toast(err.message, "error");
    }
  };

  const percent = pc?.percent ?? 0;
  const dash = 97.4;

  return (
    <DashboardShell nav={seekerNav} title="Resume">
      {jobPath && resume && !uploading && (
        <Button as={Link} to={jobPath} variant="secondary" size="sm" className="mb-4">Return to the job</Button>
      )}
      <AsyncBlock loading={loading} error={error} onRetry={reload} hasData={!!data} skeleton={<CardSkeletons count={2} className="grid gap-6 lg:grid-cols-[1fr_320px]" itemClass="h-56" />}>
        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <div className="rounded-card border border-borderc bg-white p-6 shadow-softer">
            <h3 className="text-sm font-semibold text-textp">Your Resume</h3>

            {resume ? (
              <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-borderc p-4">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary"><FileText size={19} /></span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-textp">{resume.file_name}</p>
                    <p className="text-xs text-texts">Updated {resume.updated}</p>
                  </div>
                </div>
                <div className="flex shrink-0 gap-3">
                  <button onClick={download} className="text-texts hover:text-primary" aria-label="Download resume"><Download size={17} /></button>
                  <button onClick={removeResume} className="text-texts hover:text-red-500" aria-label="Delete resume"><Trash2 size={17} /></button>
                </div>
              </div>
            ) : (
              <p className="mt-4 text-sm text-texts">No resume uploaded yet. You need one to apply for jobs.</p>
            )}

            <input ref={fileRef} type="file" accept=".pdf,.doc,.docx" onChange={handleUpload} className="hidden" />
            <Button variant="secondary" size="sm" className="mt-4" icon={Upload} loading={uploading} onClick={() => fileRef.current?.click()}>
              {resume ? "Upload New Version" : "Upload Resume"}
            </Button>
            <p className="mt-2 text-xs text-texts">PDF, DOC or DOCX · max {MAX_MB} MB</p>

            {resume && (
              <div className="mt-6 border-t border-borderc pt-5">
                <Checkbox label="Make my resume visible to recruiters (appear in candidate search)" checked={!!resume.visible} onChange={toggleVisible} />
              </div>
            )}
          </div>

          <div className="rounded-card border border-borderc bg-white p-5 shadow-softer">
            <h3 className="text-sm font-semibold text-textp">Profile Strength</h3>
            <div className="mt-3 flex items-center gap-3">
              <div className="relative h-16 w-16 shrink-0">
                <svg viewBox="0 0 36 36" className="h-16 w-16 -rotate-90">
                  <circle cx="18" cy="18" r="15.5" fill="none" stroke="#E2E8F0" strokeWidth="3" />
                  <circle cx="18" cy="18" r="15.5" fill="none" stroke="#2563EB" strokeWidth="3" strokeDasharray={dash} strokeDashoffset={dash - (dash * percent) / 100} strokeLinecap="round" />
                </svg>
                <span className="absolute inset-0 flex items-center justify-center text-sm font-bold text-textp">{percent}%</span>
              </div>
              <p className="text-xs text-texts">{pc?.missing?.length ? pc.missing.slice(0, 2).join(". ") + "." : "Your profile is complete!"}</p>
            </div>
            {pc?.missing?.length > 0 && <Button as={Link} to="/seeker/settings?tab=Profile" variant="secondary" size="sm" fullWidth className="mt-4">Improve Profile</Button>}
          </div>
        </div>
      </AsyncBlock>
    </DashboardShell>
  );
}
