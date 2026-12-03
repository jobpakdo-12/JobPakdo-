import React, { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, MessageSquare, Send } from "lucide-react";
import { Avatar } from "../components/ui/Avatar";
import { EmptyState } from "../components/ui/Misc";
import { Spinner, ErrorState } from "../components/ui/State";
import Button from "../components/ui/Button";
import { useApi } from "../hooks/useApi";
import { api } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

export default function Messages() {
  const [params, setParams] = useSearchParams();
  const activeId = Number(params.get("c")) || null;
  const list = useApi("/conversations");
  const { refreshCounts } = useAuth();

  // Refresh the inbox every 20s so new conversations appear.
  useEffect(() => {
    const t = setInterval(() => list.reload(), 20000);
    return () => clearInterval(t);
  }, [list.reload]);

  const conversations = list.data || [];

  return (
    <div className="container-app py-6">
      <div className="grid h-[calc(100vh-9rem)] min-h-[480px] overflow-hidden rounded-card border border-borderc bg-white shadow-softer md:grid-cols-[320px_1fr]">
        {/* Inbox */}
        <div className={`flex flex-col border-r border-borderc ${activeId ? "hidden md:flex" : "flex"}`}>
          <div className="border-b border-borderc px-5 py-4">
            <h1 className="text-base font-semibold text-textp">Messages</h1>
          </div>
          <div className="flex-1 overflow-y-auto">
            {list.loading && !list.data ? (
              <div className="flex justify-center py-10"><Spinner /></div>
            ) : list.error && !list.data ? (
              <div className="p-4"><ErrorState error={list.error} onRetry={list.reload} /></div>
            ) : conversations.length === 0 ? (
              <p className="px-5 py-10 text-center text-sm text-texts">No conversations yet. Use the Message button on a profile or job to start one.</p>
            ) : (
              conversations.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setParams({ c: c.id })}
                  className={`flex w-full items-center gap-3 border-b border-borderc px-5 py-3.5 text-left transition-colors hover:bg-slate-50 ${activeId === c.id ? "bg-primary-50/60" : ""}`}
                >
                  <Avatar src={c.other?.avatar_url} name={c.other?.name || "Member"} className="h-10 w-10 shrink-0 rounded-full" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-semibold text-textp">{c.other?.name || "Member"}</p>
                      <span className="shrink-0 text-[11px] text-texts">{c.last_time}</span>
                    </div>
                    <p className={`truncate text-xs ${c.unread ? "font-semibold text-textp" : "text-texts"}`}>{c.last_message || "Say hello 👋"}</p>
                  </div>
                  {c.unread > 0 && <span className="rounded-full bg-accent px-1.5 text-[11px] font-bold leading-5 text-white">{c.unread}</span>}
                </button>
              ))
            )}
          </div>
        </div>

        {/* Thread */}
        <div className={`${activeId ? "flex" : "hidden md:flex"} min-h-0 flex-col`}>
          {activeId ? (
            <Thread
              key={activeId}
              id={activeId}
              onBack={() => setParams({})}
              onActivity={() => { list.reload(); refreshCounts(); }}
            />
          ) : (
            <div className="flex flex-1 items-center justify-center p-6">
              <EmptyState icon={MessageSquare} title="Select a conversation" description="Choose a conversation from the list to read and reply." />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Thread({ id, onBack, onActivity }) {
  const { data, loading, error, reload, setData } = useApi(`/conversations/${id}`, null, { keepPrevious: false });
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef(null);
  const toast = useToast();

  useEffect(() => { if (data) onActivity(); }, [!!data]); // eslint-disable-line react-hooks/exhaustive-deps

  // Poll for new messages while the thread is open.
  useEffect(() => {
    const t = setInterval(async () => {
      try {
        const res = await api.get(`/conversations/${id}`);
        setData(res.data);
      } catch { /* ignore */ }
    }, 10000);
    return () => clearInterval(t);
  }, [id, setData]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [data?.messages?.length]);

  const send = async (e) => {
    e.preventDefault();
    const msg = text.trim();
    if (!msg) return;
    setSending(true);
    try {
      const res = await api.post(`/conversations/${id}/messages`, { message: msg });
      setData((d) => ({ ...d, messages: [...(d?.messages || []), res.data] }));
      setText("");
      onActivity();
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setSending(false);
    }
  };

  if (loading && !data) return <div className="flex flex-1 items-center justify-center"><Spinner /></div>;
  if (error) return <div className="p-6"><ErrorState error={error} onRetry={reload} /></div>;
  if (!data) return null;

  const other = data.conversation.other;
  const profileLink = other?.role === "seeker" ? `/profile/${other.id}` : null;

  return (
    <>
      <div className="flex items-center gap-3 border-b border-borderc px-5 py-3.5">
        <button onClick={onBack} className="text-texts md:hidden" aria-label="Back to inbox"><ArrowLeft size={20} /></button>
        <Avatar src={other?.avatar_url} name={other?.name || "Member"} className="h-9 w-9 rounded-full" />
        <div className="min-w-0">
          {profileLink ? (
            <Link to={profileLink} className="truncate text-sm font-semibold text-textp hover:text-primary">{other?.name}</Link>
          ) : (
            <p className="truncate text-sm font-semibold text-textp">{other?.name}</p>
          )}
          {other?.headline && <p className="truncate text-xs text-texts">{other.headline}</p>}
        </div>
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto bg-bg px-5 py-4">
        {data.messages.length === 0 && <p className="py-10 text-center text-sm text-texts">No messages yet — start the conversation.</p>}
        {data.messages.map((m) => (
          <div key={m.id} className={`flex ${m.mine ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm shadow-softer ${m.mine ? "rounded-br-sm bg-primary text-white" : "rounded-bl-sm bg-white text-textp"}`}>
              <p className="whitespace-pre-line break-words">{m.message}</p>
              <p className={`mt-1 text-[10px] ${m.mine ? "text-primary-100" : "text-texts"}`}>{m.time}</p>
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
      <form onSubmit={send} className="flex gap-2 border-t border-borderc p-3">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Write a message…"
          maxLength={5000}
          className="flex-1 rounded-pill border border-borderc bg-bg px-4 py-2.5 text-sm outline-none focus:border-primary"
          aria-label="Message"
        />
        <Button type="submit" size="md" icon={Send} loading={sending} disabled={!text.trim()} aria-label="Send" />
      </form>
    </>
  );
}
