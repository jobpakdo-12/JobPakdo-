import React from "react";
import { useNavigate } from "react-router-dom";
import { Briefcase, MessageCircle, ThumbsUp, UserPlus, Crown, CheckCheck, MessageSquare, Info, Bell } from "lucide-react";
import Button from "./ui/Button";
import { EmptyState, Pagination } from "./ui/Misc";
import { AsyncBlock, CardSkeletons } from "./ui/State";
import { useApi } from "../hooks/useApi";
import { api } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

const iconFor = { job: Briefcase, comment: MessageCircle, like: ThumbsUp, follow: UserPlus, premium: Crown, message: MessageSquare, system: Info };

export default function NotificationList() {
  const [page, setPage] = React.useState(1);
  const { data, meta, loading, error, reload, setData } = useApi("/notifications", { page });
  const { refreshCounts } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const list = data || [];
  const unread = meta?.unread ?? list.filter((n) => n.unread).length;

  const markAllRead = async () => {
    try {
      await api.post("/notifications/read-all");
      setData((l) => (l || []).map((n) => ({ ...n, unread: false })));
      refreshCounts();
    } catch (e) {
      toast(e.message, "error");
    }
  };

  const open = async (n) => {
    if (n.unread) {
      setData((l) => l.map((x) => (x.id === n.id ? { ...x, unread: false } : x)));
      api.patch(`/notifications/${n.id}/read`).then(refreshCounts).catch(() => {});
    }
    if (n.link) navigate(n.link);
  };

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm text-texts">{unread} unread</p>
        <Button variant="ghost" size="sm" icon={CheckCheck} onClick={markAllRead} disabled={!unread}>Mark all as read</Button>
      </div>
      <AsyncBlock loading={loading} error={error} onRetry={reload} hasData={!!data} skeleton={<CardSkeletons count={4} className="space-y-3" itemClass="h-16" />}>
        {list.length === 0 ? (
          <EmptyState icon={Bell} title="You're all caught up" description="New activity on your applications, posts and account will show up here." />
        ) : (
          <div className="divide-y divide-borderc rounded-card border border-borderc bg-white shadow-softer">
            {list.map((n) => {
              const Icon = iconFor[n.type] || Briefcase;
              return (
                <button
                  key={n.id}
                  onClick={() => open(n)}
                  className={`flex w-full items-start gap-3.5 px-5 py-4 text-left transition-colors hover:bg-slate-50 ${n.unread ? "bg-primary-50/40" : ""}`}
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary">
                    <Icon size={17} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-textp">{n.text}</p>
                    <p className="mt-0.5 text-xs text-texts">{n.time}</p>
                  </div>
                  {n.unread && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-accent" />}
                </button>
              );
            })}
          </div>
        )}
        {meta?.total_pages > 1 && <div className="mt-6"><Pagination page={page} total={meta.total_pages} onChange={setPage} /></div>}
      </AsyncBlock>
    </div>
  );
}
