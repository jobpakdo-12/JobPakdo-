import { LayoutDashboard, Users, Building2, Briefcase, ShieldAlert, Megaphone, CreditCard, FileText, BarChart3, Settings } from "lucide-react";

export const adminNav = [
  { label: "Overview", to: "/admin/dashboard", icon: LayoutDashboard },
  { label: "Users", to: "/admin/users", icon: Users },
  { label: "Employers", to: "/admin/employers", icon: Building2 },
  { label: "Jobs", to: "/admin/jobs", icon: Briefcase },
  { label: "Post Moderation", to: "/admin/moderation", icon: ShieldAlert },
  { label: "Ads", to: "/admin/ads", icon: Megaphone },
  { label: "Subscriptions", to: "/admin/subscriptions", icon: CreditCard },
  { label: "CMS", to: "/admin/cms", icon: FileText },
  { label: "Reports", to: "/admin/reports", icon: BarChart3 },
  { label: "Settings", to: "/admin/settings", icon: Settings },
];
