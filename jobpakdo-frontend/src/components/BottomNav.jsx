import React from "react";
import { Link, useLocation } from "react-router-dom";
import { Search, Rss, Building2, Bell, User } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { dashboardPathFor } from "../lib/format";

export default function BottomNav() {
  const loc = useLocation();
  const { user, counts } = useAuth();

  const items = [
    { icon: Search, label: "Jobs", to: "/jobs" },
    { icon: Rss, label: "Feed", to: "/feed" },
    { icon: Building2, label: "Companies", to: "/companies" },
    {
      icon: Bell,
      label: "Alerts",
      to: user ? ({ seeker: "/seeker/notifications", employer: "/employer/notifications" }[user.role] || dashboardPathFor(user.role)) : "/login",
      badge: counts.notifications,
    },
    {
      icon: User,
      label: user ? "Profile" : "Login",
      to: !user ? "/login" : user.role === "seeker" ? `/profile/${user.id}` : dashboardPathFor(user.role),
    },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 flex h-16 items-center justify-around border-t border-borderc bg-white/95 backdrop-blur-md lg:hidden">
      {items.map(({ icon: Icon, label, to, badge }) => {
        const active = loc.pathname === to;
        return (
          <Link
            key={label}
            to={to}
            className={`relative flex flex-col items-center gap-1 text-[11px] font-medium transition-colors ${active ? "text-primary" : "text-texts"}`}
          >
            <Icon size={20} strokeWidth={active ? 2.5 : 2} />
            {badge > 0 && <span className="absolute -top-1 right-1 h-2 w-2 rounded-full bg-accent" />}
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
