import React, { useState } from "react";
import { Plus, Trash2, Pencil, Pause, Play, BarChart3, MousePointerClick, Eye } from "lucide-react";
import DashboardShell from "../components/DashboardShell";
import { adminNav } from "./adminNav";
import DataTable, { StatusBadge } from "../components/ui/DataTable";
import { StatCard, Modal } from "../components/ui/Misc";
import { Label, Input, Select } from "../components/ui/Form";
import Button from "../components/ui/Button";
import { AsyncBlock, CardSkeletons } from "../components/ui/State";
import { useToast } from "../context/ToastContext";
import { useApi } from "../hooks/useApi";
import { api } from "../lib/api";
import { compact, number } from "../lib/format";

const TYPES = ["College Ad", "Training Institute", "Walk-in Drive", "Sponsored Listing", "Banner", "AdSense"];
const PLACEMENTS = ["home", "jobs", "feed", "sidebar"];
const EMPTY = { title: "", type: "Banner", placement: "home", link_url: "", banner_image: "", status: "active" };

export default function AdminAds() {
  const { data, loading, error, reload, setData } = useApi("/admin/ads");
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [file, setFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const toast = useToast();

  const openNew = () => { setForm(EMPTY); setFile(null); setErrors({}); setModal({ mode: "create" }); };
  const openEdit = (ad) => {
    setForm({ title: ad.title, type: ad.type, placement: ad.placement, link_url: ad.link_url || "", banner_image: ad.banner_image || "", status: ad.status_key });
    setFile(null);
    setErrors({});
    setModal({ mode: "edit", ad });
  };

  const save = async () => {
    if (!form.title.trim()) { setErrors({ title: "Campaign name is required" }); return; }
    setSaving(true);
    const payload = { ...form, title: form.title.trim(), link_url: form.link_url.trim() || null, banner_image: form.banner_image.trim() || null };
    if (file) payload.banner = file;
    try {
      const res = modal.mode === "create" ? await api.post("/admin/ads", payload) : await api.post(`/admin/ads/${modal.ad.id}`, payload);
      toast(res.message);
      setModal(null);
      reload();
    } catch (e) {
      setErrors(Object.fromEntries(Object.entries(e.errors || {}).map(([k, v]) => [k, v[0]])));
      toast(e.message, "error");
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (ad) => {
    try {
      const res = await api.put(`/admin/ads/${ad.id}`, { status: ad.status_key === "active" ? "inactive" : "active" });
      setData((d) => ({ ...d, ads: d.ads.map((a) => (a.id === ad.id ? res.data : a)) }));
      toast(res.message);
    } catch (e) {
      toast(e.message, "error");
    }
  };

  const remove = async (ad) => {
    if (!window.confirm(`Delete the "${ad.title}" campaign?`)) return;
    try {
      await api.delete(`/admin/ads/${ad.id}`);
      setData((d) => ({ ...d, ads: d.ads.filter((a) => a.id !== ad.id) }));
      toast("Ad campaign removed", "info");
    } catch (e) {
      toast(e.message, "error");
    }
  };

  const f = (k) => ({ value: form[k], onChange: (e) => setForm({ ...form, [k]: e.target.value }) });
  const st = data?.stats;

  return (
    <DashboardShell nav={adminNav} title="Advertisement Management">
      <AsyncBlock loading={loading} error={error} onRetry={reload} hasData={!!data} skeleton={<CardSkeletons count={3} className="grid grid-cols-2 gap-4 lg:grid-cols-3" itemClass="h-28" />}>
        {data && (
          <>
            <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-3">
              <StatCard label="Total Impressions" value={compact(st.impressions)} icon={Eye} />
              <StatCard label="Total Clicks" value={number(st.clicks)} icon={MousePointerClick} />
              <StatCard label="Click-through Rate" value={`${st.ctr}%`} icon={BarChart3} />
            </div>

            <div className="mb-5 flex items-center justify-between">
              <p className="text-sm text-texts">{st.active} active campaign{st.active === 1 ? "" : "s"}</p>
              <Button icon={Plus} size="md" onClick={openNew}>New Campaign</Button>
            </div>

            <DataTable
              columns={[
                { key: "name", label: "Campaign" },
                { key: "type", label: "Type" },
                { key: "placement", label: "Placement", render: (r) => <span className="capitalize">{r.placement}</span> },
                { key: "impressions", label: "Impressions", render: (r) => number(r.impressions) },
                { key: "clicks", label: "Clicks", render: (r) => number(r.clicks) },
                { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
              ]}
              rows={data.ads}
              emptyLabel="No ad campaigns yet"
              actions={(row) => (
                <div className="flex items-center gap-2.5">
                  <button onClick={() => openEdit(row)} className="text-texts hover:text-primary" aria-label="Edit"><Pencil size={15} /></button>
                  <button onClick={() => toggle(row)} className="text-texts hover:text-amber-600" aria-label={row.status_key === "active" ? "Pause" : "Activate"}>
                    {row.status_key === "active" ? <Pause size={15} /> : <Play size={15} />}
                  </button>
                  <button onClick={() => remove(row)} className="text-texts hover:text-red-500" aria-label="Remove"><Trash2 size={15} /></button>
                </div>
              )}
            />
          </>
        )}
      </AsyncBlock>

      <Modal
        open={!!modal}
        onClose={() => setModal(null)}
        title={modal?.mode === "edit" ? "Edit Campaign" : "New Campaign"}
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setModal(null)}>Cancel</Button>
            <Button size="sm" onClick={save} loading={saving}>Save</Button>
          </>
        }
      >
        <div className="space-y-4">
          <div><Label required>Campaign name</Label><Input {...f("title")} error={errors.title} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Type</Label><Select {...f("type")}>{TYPES.map((t) => <option key={t}>{t}</option>)}</Select></div>
            <div><Label>Placement</Label><Select {...f("placement")}>{PLACEMENTS.map((p) => <option key={p} value={p}>{p}</option>)}</Select></div>
          </div>
          <div><Label>Destination URL</Label><Input {...f("link_url")} placeholder="https://..." error={errors.link_url} /></div>
          <div><Label>Banner image URL</Label><Input {...f("banner_image")} placeholder="https://... (or upload below)" error={errors.banner_image} /></div>
          <div>
            <Label>Or upload banner</Label>
            <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] || null)} className="text-sm text-texts" />
            {errors.banner && <p className="mt-1 text-xs text-red-600">{errors.banner}</p>}
          </div>
          <div><Label>Status</Label><Select {...f("status")}><option value="active">Active</option><option value="inactive">Paused</option></Select></div>
        </div>
      </Modal>
    </DashboardShell>
  );
}
