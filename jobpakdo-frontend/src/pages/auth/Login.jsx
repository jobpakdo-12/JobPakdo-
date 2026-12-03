import React, { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Mail, Lock } from "lucide-react";
import AuthLayout from "../../components/AuthLayout";
import { Label, Input, Checkbox } from "../../components/ui/Form";
import Button from "../../components/ui/Button";
import { useToast } from "../../context/ToastContext";
import { useAuth } from "../../context/AuthContext";
import { emailError } from "../../lib/authValidation";
import { dashboardPathFor, jobReturnPath, localReturnPath } from "../../lib/format";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState({});
  const [remember, setRemember] = useState(true);
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = localReturnPath(params.get("next"));
  const signupPath = jobReturnPath(next)
    ? `/register?next=${encodeURIComponent(next)}`
    : "/register";
  const toast = useToast();
  const { login } = useAuth();

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    const errs = {};
    const emailIssue = emailError(email);
    if (emailIssue) errs.email = emailIssue;
    if (!password) errs.password = "Password is required";
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setBusy(true);
    try {
      const user = await login({ email: email.trim(), password, remember });
      toast(`Welcome back, ${user.name.split(" ")[0]}!`);
      navigate(next ?? dashboardPathFor(user.role), { replace: true });
    } catch (err) {
      setErrors({ email: err.field?.("email"), password: err.field?.("password") || (err.status === 401 ? err.message : undefined) });
      if (err.status !== 401) toast(err.message, "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout title="Welcome back" subtitle="Log in to continue your job search">
      <form className="space-y-5" onSubmit={submit} noValidate>
        <div>
          <Label htmlFor="email" required>Email address</Label>
          <Input id="email" required maxLength={190} type="email" autoComplete="email" icon={Mail} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" error={errors.email} />
        </div>
        <div>
          <Label htmlFor="password" required>Password</Label>
          <Input id="password" required type="password" autoComplete="current-password" icon={Lock} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" error={errors.password} />
        </div>
        <div className="flex items-center justify-between">
          <Checkbox label="Remember me" checked={remember} onChange={setRemember} />
          <Link to="/forgot-password" className="text-sm font-medium text-primary hover:underline">
            Forgot password?
          </Link>
        </div>
        <Button type="submit" size="md" fullWidth loading={busy}>Log In</Button>


        <p className="text-center text-sm text-texts">
          New to JobPakdo? <Link to={signupPath} className="font-semibold text-primary hover:underline">Create an account</Link>
        </p>
      </form>
    </AuthLayout>
  );
}
