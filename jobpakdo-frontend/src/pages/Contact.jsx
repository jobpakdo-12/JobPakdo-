import React, { useState } from "react";
import { Mail, Phone, MapPin, CheckCircle2 } from "lucide-react";
import { Label, Input, Select } from "../components/ui/Form";
import Button from "../components/ui/Button";
import { useToast } from "../context/ToastContext";
import { useSite } from "../context/SiteContext";
import Turnstile, { useCaptchaRequired } from "../components/Turnstile";
import { useSeo } from "../hooks/useSeo";
import { api } from "../lib/api";

export default function Contact() {
  const [form, setForm] = useState({ name: "", email: "", topic: "general", message: "" });
  const [sent, setSent] = useState(false);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [captcha, setCaptcha] = useState("");
  const [captchaKey, setCaptchaKey] = useState(0);
  const captchaRequired = useCaptchaRequired();
  const { settings } = useSite();
  const toast = useToast();
  useSeo({ title: "Contact us", description: "Questions about jobs, hiring, billing or safety on JobPakdo.in? Send us a message." });

  // Only details the admin has filled in (Admin → Settings → Company & Legal) are shown.
  const details = [
    [Mail, "Email us", settings.support_email],
    [Phone, "Call us", settings.support_phone],
    [MapPin, "Office", settings.company_address],
  ].filter(([, , v]) => v);

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.name.trim()) errs.name = "Name is required";
    if (!/^\S+@\S+\.\S+$/.test(form.email)) errs.email = "Enter a valid email";
    if (!form.message.trim()) errs.message = "Message can't be empty";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    if (captchaRequired && !captcha) {
      toast("Please complete the security check", "error");
      return;
    }

    setBusy(true);
    try {
      const res = await api.post("/contact", {
        name: form.name.trim(),
        email: form.email.trim(),
        topic: form.topic,
        message: form.message.trim(),
        captcha,
      });
      setSent(true);
      toast(res.message);
    } catch (err) {
      setErrors({ name: err.field?.("name"), email: err.field?.("email"), message: err.field?.("message") });
      toast(err.message, "error");
      setCaptcha("");
      setCaptchaKey((k) => k + 1);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container-app py-12">
      <div className="mx-auto max-w-4xl">
        <h1 className="text-h2m font-semibold text-textp md:text-h2 text-center">Get in touch</h1>
        <p className="mt-2 text-center text-[15px] text-texts">Have a question or need help? Send us a message and our team will get back to you by email.</p>

        <div className={`mt-10 grid gap-8 ${details.length ? "lg:grid-cols-[1fr_1.3fr]" : "mx-auto max-w-xl"}`}>
          {details.length > 0 && <div className="space-y-5">
            {details.map(([Icon, title, val]) => (
              <div key={title} className="flex items-start gap-4 rounded-card border border-borderc bg-white p-5 shadow-softer">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary"><Icon size={19} /></span>
                <div>
                  <p className="text-sm font-semibold text-textp">{title}</p>
                  <p className="select-all whitespace-pre-line text-sm text-texts">{val}</p>
                </div>
              </div>
            ))}
          </div>}

          {sent ? (
            <div className="flex flex-col items-center justify-center rounded-card border border-emerald-200 bg-emerald-50 p-10 text-center shadow-softer animate-fadeUp">
              <CheckCircle2 size={36} className="text-emerald-600" />
              <p className="mt-4 text-base font-semibold text-emerald-700">Message sent!</p>
              <p className="mt-1 text-sm text-emerald-600">We'll reply to {form.email} as soon as we can.</p>
              <Button variant="secondary" size="sm" className="mt-5" onClick={() => { setSent(false); setCaptcha(""); setCaptchaKey((k) => k + 1); setForm({ name: "", email: "", topic: "general", message: "" }); }}>
                Send Another Message
              </Button>
            </div>
          ) : (
            <form onSubmit={submit} noValidate className="space-y-4 rounded-card border border-borderc bg-white p-6 shadow-softer">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="fname">Full name</Label>
                  <Input id="fname" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Your name" error={errors.name} />
                </div>
                <div>
                  <Label htmlFor="femail">Email</Label>
                  <Input id="femail" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" error={errors.email} />
                </div>
              </div>
              <div>
                <Label htmlFor="topic">Topic</Label>
                <Select id="topic" value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })}>
                  <option value="general">General Inquiry</option>
                  <option value="employer">Employer Support</option>
                  <option value="report">Report an Issue</option>
                  <option value="billing">Billing / Premium</option>
                </Select>
              </div>
              <div>
                <Label htmlFor="message">Message</Label>
                <textarea
                  id="message"
                  rows={5}
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  placeholder="Tell us how we can help..."
                  className={`w-full rounded-input border ${errors.message ? "border-red-400" : "border-borderc"} bg-white px-4 py-2.5 text-[15px] outline-none focus:border-primary focus:shadow-focus`}
                />
                {errors.message && <p className="mt-1.5 text-xs font-medium text-red-600">{errors.message}</p>}
              </div>
              <Turnstile onToken={setCaptcha} resetKey={captchaKey} />
              <Button type="submit" size="md" fullWidth loading={busy}>Send Message</Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
