import { LayoutDashboard, FileCheck, Bookmark, FileText, Rss, Bell, Crown, Settings, MessageSquare } from "lucide-react";

export const seekerNav = [
  { label: "Dashboard", to: "/seeker/dashboard", icon: LayoutDashboard },
  { label: "Applied Jobs", to: "/seeker/applied", icon: FileCheck },
  { label: "Saved Jobs", to: "/seeker/saved", icon: Bookmark },
  { label: "Resume", to: "/seeker/resume", icon: FileText },
  { label: "Social Feed", to: "/feed", icon: Rss },
  { label: "Messages", to: "/messages", icon: MessageSquare },
  { label: "Notifications", to: "/seeker/notifications", icon: Bell },
  { label: "Premium", to: "/pricing", icon: Crown },
  { label: "Settings", to: "/seeker/settings", icon: Settings },
];
