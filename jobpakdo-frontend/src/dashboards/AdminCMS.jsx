import React, { useState } from "react";
import { Plus, Pencil, Trash2, CheckCircle2, Mail } from "lucide-react";
import DashboardShell from "../components/DashboardShell";
import { adminNav } from "./adminNav";
import { Tabs, Modal, Pagination } from "../components/ui/Misc";
import { Label, Input, Select, Textarea } from "../components/ui/Form";
import Button from "../components/ui/Button";
import DataTable, { StatusBadge } from "../components/ui/DataTable";
import { AsyncBlock, CardSkeletons } from "../components/ui/State";
import { useToast } from "../context/ToastContext";
import { useApi } from "../hooks/useApi";
import { api } from "../lib/api";

const TABS = ["Blogs", "FAQ", "Announcements", "Messages"];

export default function AdminCMS() {
  const [tab, setTab] = useState("Blogs");
  return (
    <DashboardShell nav={adminNav} title="CMS">
      <Tabs tabs={TABS} active={tab} onChange={setTab} />
      <div className="mt-6">
        {tab === "Blogs" && <BlogsTab />}
        {tab === "FAQ" && <FaqTab />}
        {tab === "Announcements" && <AnnouncementsTab />}
        {tab === "Messages" && <MessagesTab />}
      </div>
    </DashboardShell>
  );
}

/** Generic create/edit/delete flow shared by the CMS tabs. */
function useCrud(base, reload) {
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});

  const save = async (id, payload, { method = "put" } = {}) => {
    setSaving(true);
    setErrors({});
    try {
      const res = id ? await api[method](`${base}/${id}`, payload) : await api.post(base, payload);
      toast(res.message);
      reload();
      return true;
    } catch (e) {
      setErrors(Object.fromEntries(Object.entries(e.errors || {}).map(([k, v]) => [k, v[0]])));
      toast(e.message, "error");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id, label) => {
    if (!window.confirm(`Delete ${label}? This cannot be undone.`)) return;
    try {
      const res = await api.delete(`${base}/${id}`);
      toast(res.message, "info");
      reload();
    } catch (e) {
      toast(e.message, "error");
    }
  };

  return { save, remove, saving, errors, setErrors };
}

function BlogsTab() {
  const [page, setPage] = useState(1);
  const { data, meta, loading, error, reload } = useApi("/admin/blogs", { page });
  const crud = useCrud("/admin/blogs", reload);
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState({});
  const [cover, setCover] = useState(null);

  const open = (b) => {
    setForm(b ? { title: b.title, excerpt: b.excerpt || "", content: b.content || "", tag: b.tag || "", author: b.author || "", status: (b.status || "Published").toLowerCase(), cover_image_url: b.img || "" }
      : { title: "", excerpt: "", content: "", tag: "Career Tips", author: "", status: "published", cover_image_url: "" });
    setCover(null);
    crud.setErrors({});
    setModal(b ? { id: b.id } : { id: null });
  };

  const submit = async () => {
    const payload = { ...form, cover_image_url: form.cover_image_url.trim() || null };
    if (cover) payload.cover_image = cover;
    // Multipart requests must use POST; the API accepts POST for updates too.
    if (await crud.save(modal.id, payload, { method: "post" })) setModal(null);
  };

  const f = (k) => ({ value: form[k] ?? "", onChange: (e) => setForm({ ...form, [k]: e.target.value }) });

  return (
    <>
      <div className="mb-4 flex justify-end"><Button icon={Plus} size="sm" onClick={() => open(null)}>New Blog Post</Button></div>
      <AsyncBlock loading={loading} error={error} onRetry={reload} hasData={!!data} skeleton={<CardSkeletons count={1} className="" itemClass="h-64" />}>
        <DataTable
          columns={[
            { key: "title", label: "Title" },
            { key: "tag", label: "Tag" },
            { key: "author", label: "Author" },
            { key: "date", label: "Date" },
            { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
          ]}
          rows={data || []}
          emptyLabel="No blog posts yet"
          actions={(row) => (
            <div className="flex gap-2.5">
              <button onClick={() => open(row)} className="text-texts hover:text-primary" aria-label="Edit"><Pencil size={15} /></button>
              <button onClick={() => crud.remove(row.id, `"${row.title}"`)} className="text-texts hover:text-red-500" aria-label="Delete"><Trash2 size={15} /></button>
            </div>
          )}
        />
        {meta?.total_pages > 1 && <div className="mt-6"><Pagination page={page} total={meta.total_pages} onChange={setPage} /></div>}
      </AsyncBlock>

      <Modal open={!!modal} onClose={() => setModal(null)} size="lg" title={modal?.id ? "Edit Blog Post" : "New Blog Post"}
        footer={<><Button variant="secondary" size="sm" onClick={() => setModal(null)}>Cancel</Button><Button size="sm" onClick={submit} loading={crud.saving}>Save</Button></>}>
        <div className="space-y-4">
          <div><Label required>Title</Label><Input {...f("title")} error={crud.errors.title} /></div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div><Label>Tag</Label><Input {...f("tag")} placeholder="Resume Tips" /></div>
            <div><Label>Author</Label><Input {...f("author")} placeholder="JobPakdo Team" /></div>
            <div><Label>Status</Label><Select {...f("status")}><option value="published">Published</option><option value="draft">Draft</option></Select></div>
          </div>
          <div><Label>Excerpt</Label><Input {...f("excerpt")} maxLength={500} placeholder="One-line summary shown on the blog list" /></div>
          <div><Label required>Content</Label><Textarea rows={10} {...f("content")} error={crud.errors.content} /></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><Label>Cover image URL</Label><Input {...f("cover_image_url")} placeholder="https://..." error={crud.errors.cover_image_url} /></div>
            <div><Label>Or upload cover</Label><input type="file" accept="image/*" onChange={(e) => setCover(e.target.files?.[0] || null)} className="mt-2 text-sm text-texts" />{crud.errors.cover_image && <p className="text-xs text-red-600">{crud.errors.cover_image}</p>}</div>
          </div>
        </div>
      </Modal>
    </>
  );
}

function FaqTab() {
  const { data, loading, error, reload } = useApi("/admin/faqs");
  const crud = useCrud("/admin/faqs", reload);
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState({});

  const open = (x) => {
    setForm(x ? { question: x.question, answer: x.answer, status: x.status.toLowerCase() } : { question: "", answer: "", status: "published" });
    crud.setErrors({});
    setModal({ id: x?.id || null });
  };
  const submit = async () => { if (await crud.save(modal.id, form)) setModal(null); };
  const f = (k) => ({ value: form[k] ?? "", onChange: (e) => setForm({ ...form, [k]: e.target.value }) });

  return (
    <>
      <div className="mb-4 flex justify-end"><Button icon={Plus} size="sm" onClick={() => open(null)}>New FAQ</Button></div>
      <AsyncBlock loading={loading} error={error} onRetry={reload} hasData={!!data} skeleton={<CardSkeletons count={1} className="" itemClass="h-64" />}>
        <DataTable
          columns={[
            { key: "question", label: "Question", render: (r) => <span className="whitespace-normal">{r.question}</span> },
            { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
          ]}
          rows={data || []}
          emptyLabel="No FAQs yet"
          actions={(row) => (
            <div className="flex gap-2.5">
              <button onClick={() => open(row)} className="text-texts hover:text-primary" aria-label="Edit"><Pencil size={15} /></button>
              <button onClick={() => crud.remove(row.id, "this FAQ")} className="text-texts hover:text-red-500" aria-label="Delete"><Trash2 size={15} /></button>
            </div>
          )}
        />
      </AsyncBlock>
      <Modal open={!!modal} onClose={() => setModal(null)} title={modal?.id ? "Edit FAQ" : "New FAQ"}
        footer={<><Button variant="secondary" size="sm" onClick={() => setModal(null)}>Cancel</Button><Button size="sm" onClick={submit} loading={crud.saving}>Save</Button></>}>
        <div className="space-y-4">
          <div><Label required>Question</Label><Input {...f("question")} error={crud.errors.question} /></div>
          <div><Label required>Answer</Label><Textarea rows={5} {...f("answer")} error={crud.errors.answer} /></div>
          <div><Label>Status</Label><Select {...f("status")}><option value="published">Published</option><option value="draft">Draft</option></Select></div>
        </div>
      </Modal>
    </>
  );
}

function AnnouncementsTab() {
  const { data, loading, error, reload } = useApi("/admin/announcements");
  const crud = useCrud("/admin/announcements", reload);
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState({});
  const toDate = (iso) => (iso ? iso.slice(0, 10) : "");

  const open = (x) => {
    setForm(x ? { title: x.title, message: x.message, status: x.status.toLowerCase(), publish_at: toDate(x.publish_at), expires_at: toDate(x.expires_at) }
      : { title: "", message: "", status: "published", publish_at: "", expires_at: "" });
    crud.setErrors({});
    setModal({ id: x?.id || null });
  };
  const submit = async () => {
    const payload = { ...form, publish_at: form.publish_at || null, expires_at: form.expires_at || null };
    if (await crud.save(modal.id, payload)) setModal(null);
  };
  const f = (k) => ({ value: form[k] ?? "", onChange: (e) => setForm({ ...form, [k]: e.target.value }) });

  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="text-sm text-texts">Published announcements show as a banner at the top of every public page.</p>
        <Button icon={Plus} size="sm" onClick={() => open(null)}>Create Announcement</Button>
      </div>
      <AsyncBlock loading={loading} error={error} onRetry={reload} hasData={!!data} skeleton={<CardSkeletons count={1} className="" itemClass="h-40" />}>
        <DataTable
          columns={[
            { key: "title", label: "Title" },
            { key: "message", label: "Message", render: (r) => <span className="block max-w-xs truncate">{r.message}</span> },
            { key: "expires_at", label: "Expires", render: (r) => (r.expires_at ? new Date(r.expires_at).toLocaleDateString("en-IN") : "—") },
            { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
          ]}
          rows={data || []}
          emptyLabel="No platform announcements"
          actions={(row) => (
            <div className="flex gap-2.5">
              <button onClick={() => open(row)} className="text-texts hover:text-primary" aria-label="Edit"><Pencil size={15} /></button>
              <button onClick={() => crud.remove(row.id, "this announcement")} className="text-texts hover:text-red-500" aria-label="Delete"><Trash2 size={15} /></button>
            </div>
          )}
        />
      </AsyncBlock>
      <Modal open={!!modal} onClose={() => setModal(null)} title={modal?.id ? "Edit Announcement" : "New Announcement"}
        footer={<><Button variant="secondary" size="sm" onClick={() => setModal(null)}>Cancel</Button><Button size="sm" onClick={submit} loading={crud.saving}>Save</Button></>}>
        <div className="space-y-4">
          <div><Label required>Title</Label><Input {...f("title")} error={crud.errors.title} /></div>
          <div><Label required>Message</Label><Textarea rows={3} {...f("message")} error={crud.errors.message} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Starts</Label><Input type="date" {...f("publish_at")} /></div>
            <div><Label>Expires</Label><Input type="date" {...f("expires_at")} error={crud.errors.expires_at} /></div>
          </div>
          <div><Label>Status</Label><Select {...f("status")}><option value="published">Published</option><option value="draft">Draft</option></Select></div>
        </div>
      </Modal>
    </>
  );
}

function MessagesTab() {
  const [status, setStatus] = useState("new");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(null);
  const { data, meta, loading, error, reload, setData } = useApi("/admin/contacts", { status, page });
  const toast = useToast();

  const resolve = async (row) => {
    try {
      await api.patch(`/admin/contacts/${row.id}`, { status: "resolved" });
      setData((l) => (status === "new" ? l.filter((x) => x.id !== row.id) : l.map((x) => (x.id === row.id ? { ...x, status: "Resolved" } : x))));
      toast("Marked as resolved");
      setOpen(null);
    } catch (e) {
      toast(e.message, "error");
    }
  };

  return (
    <>
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm text-texts">Messages from the Contact page</p>
        <Select className="w-40" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Status">
          <option value="new">New</option>
          <option value="resolved">Resolved</option>
          <option value="">All</option>
        </Select>
      </div>
      <AsyncBlock loading={loading} error={error} onRetry={reload} hasData={!!data} skeleton={<CardSkeletons count={1} className="" itemClass="h-40" />}>
        <DataTable
          columns={[
            { key: "name", label: "From", render: (r) => <div><p className="font-medium">{r.name}</p><p className="text-xs text-texts">{r.email}</p></div> },
            { key: "topic", label: "Topic" },
            { key: "message", label: "Message", render: (r) => <button onClick={() => setOpen(r)} className="block max-w-xs truncate text-left hover:text-primary">{r.message}</button> },
            { key: "date", label: "Date" },
            { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
          ]}
          rows={data || []}
          emptyLabel="No messages"
          actions={(row) => (
            <div className="flex gap-2.5">
              <a href={`mailto:${row.email}?subject=${encodeURIComponent("Re: your message to JobPakdo")}`} className="text-texts hover:text-primary" aria-label="Reply by email"><Mail size={15} /></a>
              {row.status !== "Resolved" && <button onClick={() => resolve(row)} className="text-texts hover:text-emerald-600" aria-label="Mark resolved"><CheckCircle2 size={15} /></button>}
            </div>
          )}
        />
        {meta?.total_pages > 1 && <div className="mt-6"><Pagination page={page} total={meta.total_pages} onChange={setPage} /></div>}
      </AsyncBlock>
      <Modal open={!!open} onClose={() => setOpen(null)} title={`Message from ${open?.name || ""}`}
        footer={open && (
          <>
            <Button as="a" href={`mailto:${open.email}`} variant="secondary" size="sm" icon={Mail}>Reply</Button>
            {open.status !== "Resolved" && <Button size="sm" onClick={() => resolve(open)}>Mark resolved</Button>}
          </>
        )}>
        {open && (
          <div className="space-y-2 text-sm">
            <p className="text-texts">{open.email} · {open.topic} · {open.date}</p>
            <p className="whitespace-pre-line text-textp">{open.message}</p>
          </div>
        )}
      </Modal>
    </>
  );
}
