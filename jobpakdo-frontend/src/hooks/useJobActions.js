import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

/** Sends guests to login (and back here afterwards). Returns false if the action should stop. */
export function useRequireLogin() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const loc = useLocation();
  const toast = useToast();
  return useCallback(
    (message = "Please log in to continue") => {
      if (user) return true;
      toast(message, "info");
      navigate(`/login?next=${encodeURIComponent(loc.pathname + loc.search)}`);
      return false;
    },
    [user, navigate, loc, toast]
  );
}

/** Save / unsave a job for the signed-in seeker. */
export function useSaveJob(job, onChange) {
  const [saved, setSaved] = useState(!!job?.is_saved);
  const [busy, setBusy] = useState(false);
  useEffect(() => setSaved(!!job?.is_saved), [job?.id, job?.is_saved]);
  const { user } = useAuth();
  const toast = useToast();
  const requireLogin = useRequireLogin();

  const toggle = useCallback(async () => {
    if (!requireLogin("Log in to save jobs")) return;
    if (user.role !== "seeker") {
      toast("Only job seeker accounts can save jobs", "info");
      return;
    }
    setBusy(true);
    const next = !saved;
    setSaved(next);
    try {
      const res = next ? await api.post(`/jobs/${job.id}/save`) : await api.delete(`/jobs/${job.id}/save`);
      toast(res.message || (next ? "Job saved" : "Removed from saved jobs"));
      onChange?.(next);
    } catch (e) {
      setSaved(!next);
      toast(e.message, "error");
    } finally {
      setBusy(false);
    }
  }, [saved, job?.id, user, requireLogin, toast, onChange]);

  return [saved, toggle, busy, setSaved];
}

/** Follow / unfollow a company. */
export function useFollowCompany(company) {
  const [following, setFollowing] = useState(!!company?.is_following);
  const [busy, setBusy] = useState(false);
  useEffect(() => setFollowing(!!company?.is_following), [company?.id, company?.is_following]);
  const toast = useToast();
  const requireLogin = useRequireLogin();

  const toggle = useCallback(async () => {
    if (!requireLogin("Log in to follow companies")) return;
    setBusy(true);
    const next = !following;
    setFollowing(next);
    try {
      const res = next ? await api.post(`/companies/${company.id}/follow`) : await api.delete(`/companies/${company.id}/follow`);
      toast(res.message);
    } catch (e) {
      setFollowing(!next);
      toast(e.message, "error");
    } finally {
      setBusy(false);
    }
  }, [following, company?.id, requireLogin, toast]);

  return [following, toggle, busy, setFollowing];
}

/** Open (or create) a conversation with a member and go to the Messages page. */
export function useStartConversation() {
  const navigate = useNavigate();
  const toast = useToast();
  const requireLogin = useRequireLogin();
  return useCallback(
    async (receiverId) => {
      if (!requireLogin("Log in to send messages")) return;
      try {
        const res = await api.post("/conversations", { receiver_id: receiverId });
        navigate(`/messages?c=${res.data.id}`);
      } catch (e) {
        toast(e.message, "error");
      }
    },
    [navigate, toast, requireLogin]
  );
}
