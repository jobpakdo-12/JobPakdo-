import React, { useEffect, useRef, useState } from "react";
import { isAdminRole } from "../../lib/format";
import { Link } from "react-router-dom";
import { ThumbsUp, MessageCircle, Share2, MoreHorizontal, Send, Image as ImageIcon, HelpCircle, Trophy, Trash2, Flag, X } from "lucide-react";
import Button from "../ui/Button";
import { CompanyLogo, Avatar } from "../ui/Avatar";
import { useToast } from "../../context/ToastContext";
import { useAuth } from "../../context/AuthContext";
import { useRequireLogin } from "../../hooks/useJobActions";
import { api } from "../../lib/api";

export default function FeedCard({ post, onDeleted }) {
  const [liked, setLiked] = useState(!!post.liked);
  const [likes, setLikes] = useState(post.likes || 0);
  const [comments, setComments] = useState(post.comments || 0);
  const [shares, setShares] = useState(post.shares || 0);
  const [commentText, setCommentText] = useState("");
  const [showComments, setShowComments] = useState(false);
  const [commentList, setCommentList] = useState(null);
  const [menu, setMenu] = useState(false);
  const [busy, setBusy] = useState(false);
  const menuRef = useRef(null);
  const toast = useToast();
  const { user } = useAuth();
  const requireLogin = useRequireLogin();

  useEffect(() => {
    const close = (e) => menuRef.current && !menuRef.current.contains(e.target) && setMenu(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const toggleLike = async () => {
    if (!requireLogin("Log in to like posts")) return;
    const next = !liked;
    setLiked(next);
    setLikes((l) => Math.max(0, l + (next ? 1 : -1)));
    try {
      const res = await api.post(`/posts/${post.id}/like`);
      setLiked(res.data.liked);
      setLikes(res.data.likes);
    } catch (e) {
      setLiked(!next);
      setLikes((l) => Math.max(0, l + (next ? -1 : 1)));
      toast(e.message, "error");
    }
  };

  const openComments = async () => {
    const next = !showComments;
    setShowComments(next);
    if (next && commentList === null) {
      try {
        const res = await api.get(`/posts/${post.id}/comments`);
        setCommentList(res.data || []);
      } catch {
        setCommentList([]);
      }
    }
  };

  const submitComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim() || !requireLogin("Log in to comment")) return;
    setBusy(true);
    try {
      const res = await api.post(`/posts/${post.id}/comments`, { comment: commentText.trim() });
      setCommentList((l) => [res.data, ...(l || [])]);
      setComments(res.data.comments);
      setCommentText("");
      toast("Comment posted");
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setBusy(false);
    }
  };

  const share = async () => {
    const url = `${window.location.origin}/feed#post-${post.id}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: `${post.name} on JobPakdo`, text: post.text.slice(0, 120), url });
      } else {
        await navigator.clipboard.writeText(url);
        toast("Link copied to clipboard");
      }
      const res = await api.post(`/posts/${post.id}/share`).catch(() => null);
      if (res?.data) setShares(res.data.shares);
    } catch { /* user cancelled share sheet */ }
  };

  const report = async () => {
    setMenu(false);
    if (!requireLogin("Log in to report posts")) return;
    try {
      const res = await api.post(`/posts/${post.id}/report`, { reason: "Reported by a user" });
      toast(res.message, "info");
    } catch (e) {
      toast(e.message, "error");
    }
  };

  const remove = async () => {
    setMenu(false);
    if (!window.confirm("Delete this post? This cannot be undone.")) return;
    try {
      await api.delete(`/posts/${post.id}`);
      toast("Post deleted", "info");
      onDeleted?.(post.id);
    } catch (e) {
      toast(e.message, "error");
    }
  };

  const canDelete = post.is_mine || isAdminRole(user?.role);
  const authorLink = post.isCompany ? `/companies/${post.company_id}` : user ? `/profile/${post.user_id}` : null;

  const Name = authorLink ? (
    <Link to={authorLink} className="text-[15px] font-semibold text-textp hover:text-primary">{post.name}</Link>
  ) : (
    <p className="text-[15px] font-semibold text-textp">{post.name}</p>
  );

  return (
    <div id={`post-${post.id}`} className="rounded-card border border-borderc bg-white p-5 shadow-softer">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          {post.isCompany && !post.avatar ? (
            <CompanyLogo name={post.name} className="h-11 w-11 rounded-full" textClassName="text-sm" />
          ) : (
            <Avatar src={post.avatar} name={post.name} className="h-11 w-11 rounded-full" />
          )}
          <div>
            {Name}
            <p className="text-xs text-texts">{post.role} · {post.time}</p>
          </div>
        </div>
        <div className="relative" ref={menuRef}>
          <button onClick={() => setMenu((m) => !m)} className="text-texts hover:text-textp" aria-label="More options">
            <MoreHorizontal size={18} />
          </button>
          {menu && (
            <div className="absolute right-0 z-10 mt-1 w-40 rounded-xl border border-borderc bg-white p-1 shadow-lift">
              {canDelete && (
                <button onClick={remove} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50">
                  <Trash2 size={14} /> Delete
                </button>
              )}
              {!post.is_mine && (
                <button onClick={report} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-textp hover:bg-slate-100">
                  <Flag size={14} /> Report
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      <p className="mt-3.5 whitespace-pre-line text-[15px] leading-relaxed text-textp">{post.text}</p>

      {post.image && <img src={post.image} alt="" loading="lazy" className="mt-3.5 max-h-96 w-full rounded-xl object-cover" />}

      <div className="mt-4 flex items-center justify-between border-t border-borderc pt-3 text-sm text-texts">
        <span>{likes} like{likes === 1 ? "" : "s"}</span>
        <span>{comments} comment{comments === 1 ? "" : "s"} · {shares} share{shares === 1 ? "" : "s"}</span>
      </div>

      <div className="mt-2 grid grid-cols-3 gap-1 border-t border-borderc pt-2">
        <button
          onClick={toggleLike}
          aria-pressed={liked}
          className={`flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold transition-colors ${liked ? "text-primary" : "text-texts hover:bg-slate-100"}`}
        >
          <ThumbsUp size={16} fill={liked ? "currentColor" : "none"} /> Like
        </button>
        <button
          onClick={openComments}
          className={`flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold transition-colors ${showComments ? "text-primary" : "text-texts hover:bg-slate-100"}`}
        >
          <MessageCircle size={16} /> Comment
        </button>
        <button onClick={share} className="flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold text-texts hover:bg-slate-100">
          <Share2 size={16} /> Share
        </button>
      </div>

      {showComments && (
        <div className="mt-3 border-t border-borderc pt-3">
          {user && (
            <form onSubmit={submitComment} className="flex gap-2">
              <input
                autoFocus
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Write a comment..."
                maxLength={1000}
                className="flex-1 rounded-pill border border-borderc bg-bg px-3.5 py-2 text-sm outline-none focus:border-primary"
              />
              <Button type="submit" size="sm" icon={Send} loading={busy} disabled={!commentText.trim()} aria-label="Post comment" />
            </form>
          )}
          <div className="mt-3 space-y-3">
            {commentList === null && <p className="text-xs text-texts">Loading comments…</p>}
            {commentList?.length === 0 && <p className="text-xs text-texts">No comments yet{user ? " — be the first." : "."}</p>}
            {commentList?.map((c) => (
              <div key={c.id} className="flex gap-2.5">
                <Avatar src={c.avatar} name={c.name} className="h-8 w-8 shrink-0 rounded-full" textClassName="text-[10px]" />
                <div className="rounded-xl bg-bg px-3 py-2">
                  <p className="text-xs font-semibold text-textp">{c.name} <span className="font-normal text-texts">· {c.time}</span></p>
                  <p className="text-sm text-textp">{c.comment}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/** Composer: text + optional image. Calls onPost(createdPost) after the API saves it. */
export function PostComposer({ avatar, name = "You", onPost, placeholder }) {
  const [text, setText] = useState("");
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef(null);
  const toast = useToast();

  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);

  const pickImage = (e) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    if (!f.type.startsWith("image/")) return toast("Please choose an image file", "error");
    if (f.size > 4 * 1024 * 1024) return toast("Image must be under 4 MB", "error");
    setImage(f);
    setPreview(URL.createObjectURL(f));
  };

  const clearImage = () => {
    setImage(null);
    setPreview(null);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!text.trim()) {
      toast("Write something before posting", "error");
      return;
    }
    setBusy(true);
    try {
      const res = await api.post("/posts", image ? { text: text.trim(), image } : { text: text.trim() });
      onPost?.(res.data);
      toast(res.message || "Post published");
      setText("");
      clearImage();
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="rounded-card border border-borderc bg-white p-5 shadow-softer">
      <div className="flex items-start gap-3">
        <Avatar src={avatar} name={name} className="h-11 w-11 shrink-0 rounded-full" />
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={text.length > 80 ? 3 : 1}
          maxLength={3000}
          placeholder={placeholder || "Start a post — share an update, achievement, or question"}
          className="flex-1 resize-none rounded-2xl border border-borderc bg-bg px-4 py-2.5 text-sm text-textp outline-none focus:border-primary"
        />
      </div>
      {preview && (
        <div className="relative mt-3">
          <img src={preview} alt="Selected" className="max-h-64 w-full rounded-xl object-cover" />
          <button type="button" onClick={clearImage} className="absolute right-2 top-2 rounded-full bg-textp/70 p-1 text-white" aria-label="Remove image">
            <X size={14} />
          </button>
        </div>
      )}
      <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={pickImage} />
      <div className="mt-4 flex flex-wrap gap-2 border-t border-borderc pt-3">
        <Button type="button" variant="ghost" size="sm" icon={ImageIcon} onClick={() => fileRef.current?.click()}>Add Image</Button>
        <Button type="button" variant="ghost" size="sm" icon={HelpCircle} onClick={() => setText((t) => t || "Quick question for the community: ")}>Ask a Question</Button>
        <Button type="button" variant="ghost" size="sm" icon={Trophy} onClick={() => setText((t) => t || "Excited to share an achievement: ")}>Share Achievement</Button>
        <Button type="submit" variant="primary" size="sm" icon={Send} className="ml-auto" loading={busy} disabled={!text.trim()}>Post</Button>
      </div>
    </form>
  );
}
