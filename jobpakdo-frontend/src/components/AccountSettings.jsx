import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Camera } from "lucide-react";
import { Label, Input, Checkbox } from "./ui/Form";
import Button from "./ui/Button";
import { Avatar } from "./ui/Avatar";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { api } from "../lib/api";

/** Account details form (name / email / phone + profile photo). */
export function AccountForm({ nameLabel = "Full name", emailLabel = "Email address" }) {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState({ name: user?.name || "", email: user?.email || "", phone: user?.phone || "" });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef(null);
  const toast = useToast();

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    try {
      const res = await api.put("/me", { name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim() || null });
      setUser(res.data);
      toast("Settings saved");
    } catch (err) {
      setErrors({ name: err.field?.("name"), email: err.field?.("email"), phone: err.field?.("phone") });
      toast(err.message, "error");
    } finally {
      setBusy(false);
    }
  };

  const uploadAvatar = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) return toast("Photo must be under 2 MB", "error");
    setUploading(true);
    try {
      const res = await api.post("/me/avatar", { avatar: file });
      setUser((u) => ({ ...u, avatar_url: res.data.avatar_url }));
      toast(res.message);
    } catch (err) {
      toast(err.field?.("avatar") || err.message, "error");
    } finally {
      setUploading(false);
    }
  };

  return (
    <form onSubmit={save} className="space-y-4" noValidate>
      <div className="flex items-center gap-4">
        <Avatar src={user?.avatar_url} name={user?.name} className="h-16 w-16 rounded-full" textClassName="text-lg" />
        <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={uploadAvatar} />
        <Button type="button" variant="secondary" size="sm" icon={Camera} loading={uploading} onClick={() => fileRef.current?.click()}>Change photo</Button>
      </div>
      <div><Label htmlFor="acc-name">{nameLabel}</Label><Input id="acc-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={errors.name} /></div>
      <div><Label htmlFor="acc-email">{emailLabel}</Label><Input id="acc-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} error={errors.email} /></div>
      <div><Label htmlFor="acc-phone">Mobile number</Label><Input id="acc-phone" type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} error={errors.phone} /></div>
      <Button type="submit" size="md" loading={busy}>Save Changes</Button>
    </form>
  );
}

/** Notification preferences. options = [[key, label], ...] */
export function PreferencesForm({ options }) {
  const { user, setUser } = useAuth();
  const [prefs, setPrefs] = useState(user?.notification_prefs || {});
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const payload = Object.fromEntries(options.map(([k]) => [k, !!prefs[k]]));
      const res = await api.put("/me/preferences", payload);
      setUser(res.data);
      toast("Preferences saved");
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={save} className="space-y-4">
      {options.map(([key, label]) => (
        <div key={key}><Checkbox label={label} checked={!!prefs[key]} onChange={(v) => setPrefs({ ...prefs, [key]: v })} /></div>
      ))}
      <Button type="submit" size="md" loading={busy}>Save Preferences</Button>
    </form>
  );
}

/** Change password. */
export function SecurityForm() {
  const [form, setForm] = useState({ current: "", next: "", confirm: "" });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  const save = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.current) errs.current = "Enter your current password";
    if (form.next.length < 8 || !/[A-Za-z]/.test(form.next) || !/\d/.test(form.next)) errs.next = "8+ characters with letters and numbers";
    if (form.next !== form.confirm) errs.confirm = "Passwords don't match";
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setBusy(true);
    try {
      const res = await api.put("/me/password", { current_password: form.current, password: form.next });
      toast(res.message || "Password updated");
      setForm({ current: "", next: "", confirm: "" });
    } catch (err) {
      setErrors({ current: err.field?.("current_password"), next: err.field?.("password") });
      toast(err.message, "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={save} className="space-y-4" noValidate>
      <div><Label htmlFor="pw-cur">Current password</Label><Input id="pw-cur" type="password" autoComplete="current-password" value={form.current} onChange={(e) => setForm({ ...form, current: e.target.value })} error={errors.current} /></div>
      <div><Label htmlFor="pw-new">New password</Label><Input id="pw-new" type="password" autoComplete="new-password" value={form.next} onChange={(e) => setForm({ ...form, next: e.target.value })} error={errors.next} /></div>
      <div><Label htmlFor="pw-conf">Confirm new password</Label><Input id="pw-conf" type="password" autoComplete="new-password" value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} error={errors.confirm} /></div>
      <p className="text-xs text-texts">Changing your password signs you out on all other devices.</p>
      <Button type="submit" size="md" loading={busy}>Update Password</Button>
    </form>
  );
}

/** Download my data + delete my account (India DPDP Act rights). */
export function PrivacyForm() {
  const { logout } = useAuth();
  const toast = useToast();
  const [downloading, setDownloading] = useState(false);
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmText, setConfirmText] = useState("");
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(false);

  const download = async () => {
    setDownloading(true);
    try {
      await api.download("/me/export", "jobpakdo-my-data.json");
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setDownloading(false);
    }
  };

  const remove = async (e) => {
    e.preventDefault();
    setDeleting(true);
    setError("");
    try {
      const res = await api.delete("/me", { body: { password } });
      toast(res.message, "info");
      await logout();
      window.location.assign("/");
    } catch (err) {
      setError(err.field?.("password") || err.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h3 className="text-sm font-semibold text-textp">Download your data</h3>
        <p className="mt-1 text-sm text-texts">Get a copy of your profile, applications, posts, messages and billing history as a JSON file.</p>
        <Button variant="secondary" size="sm" className="mt-3" loading={downloading} onClick={download}>Download my data</Button>
      </div>
      <div className="border-t border-borderc pt-6">
        <h3 className="text-sm font-semibold text-red-600">Delete account</h3>
        <p className="mt-1 text-sm text-texts">
          Permanently deletes your account, profile, resume, applications, posts and messages. Employers lose access to your applications. This cannot be undone.
        </p>
        {!open ? (
          <Button variant="danger" size="sm" className="mt-3" onClick={() => setOpen(true)}>Delete my account</Button>
        ) : (
          <form onSubmit={remove} className="mt-4 space-y-3 rounded-card border border-red-200 bg-red-50/50 p-4" noValidate>
            <div><Label htmlFor="del-pw">Your password</Label><Input id="del-pw" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} error={error} /></div>
            <div><Label htmlFor="del-confirm">Type DELETE to confirm</Label><Input id="del-confirm" value={confirmText} onChange={(e) => setConfirmText(e.target.value)} /></div>
            <div className="flex gap-2">
              <Button type="button" variant="secondary" size="sm" onClick={() => { setOpen(false); setPassword(""); setConfirmText(""); setError(""); }}>Cancel</Button>
              <Button type="submit" variant="danger" size="sm" loading={deleting} disabled={confirmText !== "DELETE" || !password}>Delete permanently</Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

/** Plan + invoices for the signed-in user. */
export function BillingPanel() {
  const [state, setState] = useState({ data: null, error: null });
  useEffect(() => {
    api.get("/subscription").then((r) => setState({ data: r.data, error: null })).catch((e) => setState({ data: null, error: e }));
  }, []);
  const d = state.data;
  if (state.error) return <p className="text-sm text-red-600">{state.error.message}</p>;
  if (!d) return <p className="text-sm text-texts">Loading…</p>;

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-sm font-semibold text-textp">Current plan</h3>
        {d.active ? (
          <p className="mt-1 text-sm text-texts"><strong className="text-textp">{d.active.plan}</strong> · active until {d.active.ends_at}</p>
        ) : (
          <p className="mt-1 text-sm text-texts">Free plan. <Link to="/pricing" className="font-semibold text-primary hover:underline">See Premium</Link></p>
        )}
        {d.pending && <p className="mt-1 text-xs text-amber-700">{d.pending.plan} request pending — our team will contact you.</p>}
      </div>
      <div>
        <h3 className="text-sm font-semibold text-textp">Billing history</h3>
        {d.invoices.length ? (
          <ul className="mt-2 divide-y divide-borderc rounded-card border border-borderc">
            {d.invoices.map((i) => (
              <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
                <span className="text-textp">{i.invoice_no} · {i.plan} · {i.date}</span>
                <span className="flex items-center gap-3 text-texts">
                  ₹{Number(i.amount).toLocaleString("en-IN")} · {i.status}
                  {i.has_invoice && <Link to={`/invoice/${i.id}`} className="font-semibold text-primary hover:underline">Invoice</Link>}
                </span>
              </li>
            ))}
          </ul>
        ) : <p className="mt-1 text-sm text-texts">No payments yet.</p>}
      </div>
    </div>
  );
}
