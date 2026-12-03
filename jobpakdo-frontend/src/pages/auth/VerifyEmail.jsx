import React, { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CheckCircle2, AlertCircle } from "lucide-react";
import AuthLayout from "../../components/AuthLayout";
import Button from "../../components/ui/Button";
import { Input } from "../../components/ui/Form";
import { Spinner } from "../../components/ui/State";
import { api } from "../../lib/api";
import { useAuth } from "../../context/AuthContext";
import { dashboardPathFor } from "../../lib/format";

/** Landing page for the link in the verification e-mail. */
function LegacyVerification() {
  const [params] = useSearchParams();
  const [state, setState] = useState({ status: "loading", message: "" });
  const { user, refreshUser } = useAuth();
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    const id = params.get("id");
    const hash = params.get("hash");
    if (!id || !hash || !params.get("signature")) {
      setState({ status: "error", message: "This verification link is incomplete. Please use the full link from the email." });
      return;
    }
    api.get(`/email/verify/${encodeURIComponent(id)}/${encodeURIComponent(hash)}`, { expires: params.get("expires"), signature: params.get("signature") })
      .then((res) => {
        setState({ status: "ok", message: res.message });
        refreshUser();
      })
      .catch((e) => setState({
        status: "error",
        message: e.status === 403 ? "This link has expired or is invalid. Log in and request a new one from your dashboard." : e.message,
      }));
  }, [params, refreshUser]);

  return (
    <AuthLayout title="Email verification" subtitle="Confirming your email address">
      {state.status === "loading" && <div className="flex justify-center py-8"><Spinner /></div>}
      {state.status === "ok" && (
        <div className="rounded-card border border-emerald-200 bg-emerald-50 p-5 text-center">
          <CheckCircle2 size={32} className="mx-auto text-emerald-600" />
          <p className="mt-3 text-sm font-medium text-emerald-700">{state.message}</p>
          <Button as={Link} to={user ? dashboardPathFor(user.role) : "/login"} size="md" className="mt-5">
            {user ? "Go to dashboard" : "Log in"}
          </Button>
        </div>
      )}
      {state.status === "error" && (
        <div className="rounded-card border border-red-200 bg-red-50 p-5 text-center">
          <AlertCircle size={32} className="mx-auto text-red-500" />
          <p className="mt-3 text-sm font-medium text-red-700">{state.message}</p>
          <Button as={Link} to={user ? dashboardPathFor(user.role) : "/login"} variant="secondary" size="md" className="mt-5">
            {user ? "Go to dashboard" : "Log in"}
          </Button>
        </div>
      )}
    </AuthLayout>
  );
}

function CodeVerification() {
  const { user, initializing, refreshUser } = useAuth();
  const [code, setCode] = useState("");
  const [pending, setPending] = useState(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [verified, setVerified] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    if (pending) return;
    setPending("verify");
    setError("");
    try {
      await api.post("/email/verify-code", { code });
      setVerified(true);
      await refreshUser();
    } catch (e) {
      setError(e.field?.("code") || e.message);
    } finally {
      setPending(null);
    }
  };

  const send = async () => {
    if (pending) return;
    setPending("send");
    setError("");
    setNotice("");
    try {
      const response = await api.post("/email/verification-notification");
      setNotice(response.message);
    } catch (e) {
      setError(e.message);
    } finally {
      setPending(null);
    }
  };

  return (
    <AuthLayout title="Verify your email" subtitle="Enter the six-digit code from your inbox">
      {initializing ? <Spinner /> : !user ? (
        <Button as={Link} to="/login?next=%2Fverify-email">Log in to verify your email</Button>
      ) : verified || user.email_verified ? (
        <div className="space-y-4">
          <p role="status">Your email is verified.</p>
          <Button as={Link} to={dashboardPathFor(user.role)}>Go to dashboard</Button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <p className="text-sm text-texts">Check the inbox for <strong>{user.email}</strong>, or request a new code.</p>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium">Verification code</span>
            <Input name="code" autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required value={code} onChange={(event) => setCode(event.target.value.replace(/[^0-9]/g, ""))} />
          </label>
          {notice && <p role="status" className="text-sm">{notice}</p>}
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={!!pending || code.length !== 6}>{pending === "verify" ? "Verifying…" : "Verify email"}</Button>
            <Button type="button" variant="secondary" disabled={!!pending} onClick={send}>{pending === "send" ? "Sending…" : "Send new code"}</Button>
          </div>
        </form>
      )}
    </AuthLayout>
  );
}

export default function VerifyEmail() {
  const [params] = useSearchParams();
  return params.has("signature") ? <LegacyVerification /> : <CodeVerification />;
}
