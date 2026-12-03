import { LayoutDashboard, Briefcase, Users, Search, Building2, Rss, Bell, CreditCard, Settings, MessageSquare } from "lucide-react";

export const employerNav = [
  { label: "Dashboard", to: "/employer/dashboard", icon: LayoutDashboard },
  { label: "Job Posts", to: "/employer/jobs", icon: Briefcase },
  { label: "Applications", to: "/employer/applications", icon: Users },
  { label: "Candidate Search", to: "/employer/search", icon: Search },
  { label: "Company Profile", to: "/employer/company", icon: Building2 },
  { label: "Company Posts", to: "/employer/posts", icon: Rss },
  { label: "Messages", to: "/messages", icon: MessageSquare },
  { label: "Notifications", to: "/employer/notifications", icon: Bell },
  { label: "Subscription", to: "/employer/subscription", icon: CreditCard },
  { label: "Settings", to: "/employer/settings", icon: Settings },
];
