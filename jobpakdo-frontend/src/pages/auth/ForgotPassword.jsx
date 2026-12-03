import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Mail, ArrowLeft, CheckCircle2 } from "lucide-react";
import AuthLayout from "../../components/AuthLayout";
import { Label, Input } from "../../components/ui/Form";
import Button from "../../components/ui/Button";
import { api } from "../../lib/api";
import { useToast } from "../../context/ToastContext";
import Turnstile, { useCaptchaRequired } from "../../components/Turnstile";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [confirmation, setConfirmation] = useState(null);
  const [busy, setBusy] = useState(false);
  const [captcha, setCaptcha] = useState("");
  const [captchaKey, setCaptchaKey] = useState(0);
  const captchaRequired = useCaptchaRequired();
  const toast = useToast();

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError("Enter a valid email");
      return;
    }
    if (captchaRequired && !captcha) {
      toast("Please complete the security check", "error");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const response = await api.post("/forgot-password", { email: email.trim(), captcha });
      setConfirmation(response.message || "If an account exists, check your inbox for a password reset link.");
    } catch (err) {
      setError(err.field?.("email") || err.field?.("captcha") || err.message);
      setCaptcha("");
      setCaptchaKey((k) => k + 1);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout title="Reset your password" subtitle="We'll email you a link to reset it">
      {!confirmation ? (
        <form className="space-y-5" onSubmit={submit} noValidate>
          <div>
            <Label htmlFor="email">Email address</Label>
            <Input id="email" type="email" autoComplete="email" icon={Mail} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" error={error} />
          </div>
          <Turnstile onToken={setCaptcha} resetKey={captchaKey} />
          <Button type="submit" size="md" fullWidth loading={busy}>Send Reset Link</Button>
          <Link to="/login" className="flex items-center justify-center gap-1.5 text-sm font-medium text-texts hover:text-primary">
            <ArrowLeft size={15} /> Back to login
          </Link>
        </form>
      ) : (
        <div className="rounded-card border border-emerald-200 bg-emerald-50 p-5 text-center animate-fadeUp">
          <CheckCircle2 size={32} className="mx-auto text-emerald-600" />
          <p className="mt-3 text-sm font-medium text-emerald-700">
            {confirmation} The link is valid for 60 minutes.
          </p>
          <Link to="/login" className="mt-4 inline-block text-sm font-semibold text-primary hover:underline">
            Back to login
          </Link>
        </div>
      )}
    </AuthLayout>
  );
}
