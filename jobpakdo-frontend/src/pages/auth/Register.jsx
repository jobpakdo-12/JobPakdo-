import React, { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { User, Mail, Lock, Phone, MapPin, Building2, Users } from "lucide-react";
import { jobReturnPath } from "../../lib/format";
import AuthLayout from "../../components/AuthLayout";
import { Label, Input, Select, Checkbox } from "../../components/ui/Form";
import Button from "../../components/ui/Button";
import { useToast } from "../../context/ToastContext";
import { useAuth } from "../../context/AuthContext";
import Turnstile, { useCaptchaRequired } from "../../components/Turnstile";

import { cityError, emailError, mobileError, normalizeMobile } from "../../lib/authValidation";

function validatePassword(pw) {
  if (pw.length < 8) return "At least 8 characters";
  if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return "Use letters and numbers";
  return null;
}

/** Map Laravel validation errors (by API field name) back onto form field names. */
function mapErrors(err, mapping) {
  const out = {};
  Object.entries(mapping).forEach(([apiField, formField]) => {
    const msg = err.field?.(apiField);
    if (msg) out[formField] = msg;
  });
  return out;
}

export default function Register() {
  const [role, setRole] = useState("seeker");
  const [params] = useSearchParams();
  const jobPath = jobReturnPath(params.get("next"));

  return (
    <AuthLayout title="Create your account" subtitle="Join JobPakdo in under a minute">
      <div className="mb-6 grid grid-cols-2 gap-2 rounded-pill bg-slate-100 p-1" role="tablist">
        {[["seeker", "Job Seeker"], ["employer", "Employer"]].map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={role === key}
            onClick={() => setRole(key)}
            className={`rounded-pill py-2 text-sm font-semibold transition-colors ${role === key ? "bg-white text-primary shadow-softer" : "text-texts"}`}
          >
            {label}
          </button>
        ))}
      </div>

      {role === "seeker" ? <SeekerForm jobPath={jobPath} /> : <EmployerForm />}

      <p className="mt-5 text-center text-sm text-texts">
        Already have an account? <Link to={jobPath ? `/login?next=${encodeURIComponent(jobPath)}` : "/login"} className="font-semibold text-primary hover:underline">Log in</Link>
      </p>
    </AuthLayout>
  );
}

function SeekerForm({ jobPath }) {
  const [form, setForm] = useState({ name: "", email: "", mobile: "", city: "", level: "fresher", password: "", agree: false });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [captcha, setCaptcha] = useState("");
  const [captchaKey, setCaptchaKey] = useState(0);
  const captchaRequired = useCaptchaRequired();
  const navigate = useNavigate();
  const toast = useToast();
  const { register } = useAuth();

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    const errs = {};
    if (!form.name.trim()) errs.name = "Name is required";
    const email = emailError(form.email);
    const phone = mobileError(form.mobile);
    const city = cityError(form.city);
    if (email) errs.email = email;
    if (phone) errs.mobile = phone;
    if (city) errs.city = city;
    const pw = validatePassword(form.password);
    if (pw) errs.password = pw;
    setErrors(errs);
    if (Object.keys(errs).length) return;
    if (!form.agree) { toast("Please accept the Terms of Service to continue", "error"); return; }
    if (captchaRequired && !captcha) { toast("Please complete the security check", "error"); return; }

    setBusy(true);
    try {
      await register({
        role: "seeker",
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        phone: normalizeMobile(form.mobile),
        city: form.city.trim(),
        experience_level: form.level,
        captcha,
      });
      toast("Account created — welcome to JobPakdo!");
      navigate(jobPath ?? "/seeker/dashboard", { replace: true });
    } catch (err) {
      setErrors(mapErrors(err, { name: "name", email: "email", password: "password", phone: "mobile", city: "city" }));
      toast(err.message, "error");
      setCaptcha("");
      setCaptchaKey((k) => k + 1);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="space-y-4" onSubmit={submit} noValidate>
      <div>
        <Label htmlFor="name" required>Full name</Label>
        <Input id="name" required autoComplete="name" icon={User} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Your full name" error={errors.name} />
      </div>
      <div>
        <Label htmlFor="email" required>Email address</Label>
        <Input id="email" required maxLength={190} type="email" autoComplete="email" icon={Mail} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" error={errors.email} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label htmlFor="mobile" required>Mobile number</Label>
          <Input id="mobile" required type="tel" autoComplete="tel" icon={Phone} value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} placeholder="98765 43210" error={errors.mobile} />
        </div>
        <div>
          <Label htmlFor="city" required>City</Label>
          <Input id="city" required maxLength={100} autoComplete="address-level2" icon={MapPin} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="Bengaluru" error={errors.city} />
        </div>
      </div>
      <div>
        <Label htmlFor="level">I am a</Label>
        <Select id="level" value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value })}>
          <option value="fresher">Fresher / Student</option>
          <option value="experienced">Experienced Professional</option>
          <option value="freelancer">Freelancer / Gig Worker</option>
        </Select>
      </div>
      <div>
        <Label htmlFor="password" required>Password</Label>
        <Input id="password" required type="password" autoComplete="new-password" icon={Lock} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="8+ characters, letters & numbers" error={errors.password} />
      </div>
      <Checkbox label={<>I agree to the <Link to="/terms" target="_blank" className="font-semibold text-primary" onClick={(e) => e.stopPropagation()}>Terms</Link> and <Link to="/privacy" target="_blank" className="font-semibold text-primary" onClick={(e) => e.stopPropagation()}>Privacy Policy</Link></>} checked={form.agree} onChange={(v) => setForm({ ...form, agree: v })} />
      <Turnstile onToken={setCaptcha} resetKey={captchaKey} />
      <Button type="submit" size="md" fullWidth loading={busy}>Create Account</Button>
    </form>
  );
}

function EmployerForm() {
  const [form, setForm] = useState({ company: "", workemail: "", hrname: "", mobile: "", size: "11-50", industry: "IT / Software", password: "", agree: false });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [captcha, setCaptcha] = useState("");
  const [captchaKey, setCaptchaKey] = useState(0);
  const captchaRequired = useCaptchaRequired();
  const navigate = useNavigate();
  const toast = useToast();
  const { register } = useAuth();

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    const errs = {};
    if (!form.company.trim()) errs.company = "Company name is required";
    if (!form.hrname.trim()) errs.hrname = "Contact person is required";
    const email = emailError(form.workemail);
    const phone = mobileError(form.mobile);
    if (email) errs.workemail = email;
    if (phone) errs.mobile = phone;
    const pw = validatePassword(form.password);
    if (pw) errs.password = pw;
    setErrors(errs);
    if (Object.keys(errs).length) return;
    if (!form.agree) { toast("Please accept the Terms to continue", "error"); return; }
    if (captchaRequired && !captcha) { toast("Please complete the security check", "error"); return; }

    setBusy(true);
    try {
      await register({
        role: "employer",
        name: form.hrname.trim(),
        email: form.workemail.trim(),
        password: form.password,
        phone: normalizeMobile(form.mobile),
        company_name: form.company.trim(),
        company_size: form.size,
        industry: form.industry,
        captcha,
      });
      toast("Employer account created — welcome to JobPakdo!");
      navigate("/employer/dashboard", { replace: true });
    } catch (err) {
      setErrors(mapErrors(err, { company_name: "company", email: "workemail", name: "hrname", password: "password", phone: "mobile" }));
      toast(err.message, "error");
      setCaptcha("");
      setCaptchaKey((k) => k + 1);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="space-y-4" onSubmit={submit} noValidate>
      <div>
        <Label htmlFor="company" required>Company name</Label>
        <Input id="company" required autoComplete="organization" icon={Building2} value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} placeholder="Your company name" error={errors.company} />
      </div>
      <div>
        <Label htmlFor="workemail" required>Work email</Label>
        <Input id="workemail" required maxLength={190} type="email" autoComplete="email" icon={Mail} value={form.workemail} onChange={(e) => setForm({ ...form, workemail: e.target.value })} placeholder="you@company.com" error={errors.workemail} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label htmlFor="hrname" required>HR name</Label>
          <Input id="hrname" required autoComplete="name" icon={User} value={form.hrname} onChange={(e) => setForm({ ...form, hrname: e.target.value })} placeholder="Contact person" error={errors.hrname} />
        </div>
        <div>
          <Label htmlFor="mobile2" required>Mobile number</Label>
          <Input id="mobile2" required type="tel" autoComplete="tel" icon={Phone} value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} placeholder="98765 43210" error={errors.mobile} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label htmlFor="size">Company size</Label>
          <Select id="size" value={form.size} onChange={(e) => setForm({ ...form, size: e.target.value })}>
            <option value="1-10">1-10</option>
            <option value="11-50">11-50</option>
            <option value="51-200">51-200</option>
            <option value="200+">200+</option>
          </Select>
        </div>
        <div>
          <Label htmlFor="industry">Industry</Label>
          <Select id="industry" value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })}>
            <option>IT / Software</option>
            <option>Finance</option>
            <option>Healthcare</option>
            <option>Manufacturing</option>
            <option>Education</option>
            <option>Retail</option>
            <option>Other</option>
          </Select>
        </div>
      </div>
      <div>
        <Label htmlFor="password2" required>Password</Label>
        <Input id="password2" required type="password" autoComplete="new-password" icon={Lock} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="8+ characters, letters & numbers" error={errors.password} />
      </div>
      <Checkbox label={<>I agree to the <Link to="/terms" target="_blank" className="font-semibold text-primary" onClick={(e) => e.stopPropagation()}>Terms</Link>, including the job posting rules</>} checked={form.agree} onChange={(v) => setForm({ ...form, agree: v })} />
      <Turnstile onToken={setCaptcha} resetKey={captchaKey} />
      <Button type="submit" size="md" fullWidth icon={Users} loading={busy}>Create Employer Account</Button>
    </form>
  );
}
