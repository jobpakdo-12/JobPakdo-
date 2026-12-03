import React, { useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { Lock, Mail } from "lucide-react";
import AuthLayout from "../../components/AuthLayout";
import { Label, Input } from "../../components/ui/Form";
import Button from "../../components/ui/Button";
import { useAuth } from "../../context/AuthContext";
import { api, tokenStore } from "../../lib/api";
import { useToast } from "../../context/ToastContext";

export default function ResetPassword() {
  const [params] = useSearchParams();
  const { hash } = useLocation();
  const fragment = new URLSearchParams(hash.slice(1));
  const linkParams = fragment.has("token") ? fragment : params;
  const token = linkParams.get("token") || "";
  const [email, setEmail] = useState(linkParams.get("email") || "");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [linkError, setLinkError] = useState("");
  const { setUser } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    const errs = {};
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) errs.email = "Enter a valid email";
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) errs.password = "8+ characters with letters and numbers";
    if (password !== confirm) errs.confirm = "Passwords don't match";
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setBusy(true);
    try {
      const res = await api.post("/reset-password", { token, email: email.trim(), password });
      tokenStore.clear();
      setUser(null);
      toast(res.message);
      navigate("/login", { replace: true });
    } catch (err) {
      const emailError = err.field?.("email");
      const passwordError = err.field?.("password");
      if (err.status === 422 && !emailError && !passwordError) {
        setLinkError(err.message);
      } else {
        setErrors({ email: emailError, password: passwordError });
        if (!emailError && !passwordError) toast(err.message, "error");
      }
    } finally {
      setBusy(false);
    }
  };

  if (!token || linkError) {
    return (
      <AuthLayout title="Invalid reset link" subtitle={linkError || "This link is incomplete or has expired."}>
        <Button as={Link} to="/forgot-password" size="md" fullWidth>Request a new link</Button>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Choose a new password" subtitle="You'll be signed out of other devices.">
      <form className="space-y-5" onSubmit={submit} noValidate>
        <div>
          <Label htmlFor="email">Email address</Label>
          <Input id="email" type="email" icon={Mail} value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} />
        </div>
        <div>
          <Label htmlFor="password">New password</Label>
          <Input id="password" type="password" autoComplete="new-password" icon={Lock} value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password} />
        </div>
        <div>
          <Label htmlFor="confirm">Confirm new password</Label>
          <Input id="confirm" type="password" autoComplete="new-password" icon={Lock} value={confirm} onChange={(e) => setConfirm(e.target.value)} error={errors.confirm} />
        </div>
        <Button type="submit" size="md" fullWidth loading={busy}>Reset Password</Button>
      </form>
    </AuthLayout>
  );
}
