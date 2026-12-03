import { Link } from "react-router-dom";
import { MailWarning } from "lucide-react";
import { isAdminRole } from "../lib/format";
import { useAuth } from "../context/AuthContext";
import { useSite } from "../context/SiteContext";

export default function VerifyEmailBanner() {
  const { user } = useAuth();
  const { settings } = useSite();

  if (!user || user.email_verified !== false || isAdminRole(user.role) || settings.require_email_verification === false) return null;

  return (
    <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 bg-amber-50 px-4 py-2 text-center text-sm text-amber-800">
      <MailWarning size={16} className="shrink-0" />
      <span>Please verify <strong>{user.email}</strong> to apply, post and send messages.</span>
      <Link to="/verify-email" className="font-semibold underline">Verify email</Link>
    </div>
  );
}
