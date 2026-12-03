import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Briefcase, Menu, X, Bell, LogOut, ExternalLink } from "lucide-react";
import { Avatar } from "./ui/Avatar";
import VerifyEmailBanner from "./VerifyEmailBanner";
import { useAuth } from "../context/AuthContext";

export default function DashboardShell({ nav, children, title, actions }) {
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  const navigate = useNavigate();
  const { user, counts, logout } = useAuth();
  const notifItem = nav.find((n) => n.label === "Notifications");
  const settingsItem = nav.find((n) => n.label === "Settings");

  const displayName = user?.role === "employer" && user?.company?.name ? user.company.name : user?.name;
  const avatar = user?.role === "employer" ? user?.company?.logo_url : user?.avatar_url;

  const doLogout = async () => {
    await logout();
    navigate("/login");
  };

  const badgeFor = (item) => {
    if (item.label === "Notifications") return counts.notifications;
    if (item.label === "Messages") return counts.messages;
    return 0;
  };

  const NavLinks = ({ onNavigate }) => (
    <>
      {nav.map((item) => {
        const badge = badgeFor(item);
        return (
          <Link
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
              loc.pathname === item.to ? "bg-primary-50 text-primary" : "text-texts hover:bg-slate-100 hover:text-textp"
            }`}
          >
            <item.icon size={17} /> <span className="flex-1">{item.label}</span>
            {badge > 0 && <span className="rounded-full bg-accent px-1.5 text-[11px] font-bold leading-5 text-white">{badge}</span>}
          </Link>
        );
      })}
    </>
  );

  return (
    <div className="flex min-h-screen bg-bg">
      {/* Sidebar - desktop */}
      <aside className="hidden w-64 shrink-0 border-r border-borderc bg-white lg:flex lg:flex-col">
        <Link to="/" className="flex h-16 items-center gap-2 border-b border-borderc px-6">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-white">
            <Briefcase size={16} strokeWidth={2.5} />
          </span>
          <span className="text-base font-extrabold text-textp">JobPakdo<span className="text-primary">.in</span></span>
        </Link>
        <nav className="flex-1 space-y-1 overflow-y-auto p-4">
          <NavLinks />
        </nav>
        <div className="border-t border-borderc p-4">
          <Link to="/" className="flex items-center gap-3 rounded-xl px-3.5 py-2 text-sm font-medium text-texts hover:bg-slate-100">
            <ExternalLink size={16} /> View site
          </Link>
          <button onClick={doLogout} className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2 text-sm font-medium text-red-600 hover:bg-red-50">
            <LogOut size={16} /> Log out
          </button>
        </div>
      </aside>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="absolute inset-0 bg-textp/40" onClick={() => setOpen(false)} />
          <div className="relative flex h-full w-72 flex-col bg-white p-4 animate-fadeUp">
            <div className="mb-4 flex items-center justify-between">
              <span className="text-base font-extrabold text-textp">JobPakdo<span className="text-primary">.in</span></span>
              <button onClick={() => setOpen(false)} aria-label="Close menu"><X size={20} /></button>
            </div>
            <nav className="flex-1 space-y-1 overflow-y-auto">
              <NavLinks onNavigate={() => setOpen(false)} />
            </nav>
            <button onClick={doLogout} className="mt-4 flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50">
              <LogOut size={16} /> Log out
            </button>
          </div>
        </div>
      )}

      <div className="flex-1 min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-borderc bg-white/90 px-5 backdrop-blur-md lg:px-8">
          <div className="flex items-center gap-3">
            <button onClick={() => setOpen(true)} className="text-textp lg:hidden" aria-label="Open menu"><Menu size={22} /></button>
            <h1 className="text-base font-semibold text-textp lg:text-lg">{title}</h1>
          </div>
          <div className="flex items-center gap-4">
            {actions}
            {notifItem && (
              <Link to={notifItem.to} className="relative text-texts hover:text-textp" aria-label="Notifications">
                <Bell size={19} />
                {counts.notifications > 0 && <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-accent" />}
              </Link>
            )}
            <Link to={settingsItem?.to || "#"} aria-label="Account settings" className="flex items-center gap-2.5">
              <span className="hidden text-right sm:block">
                <span className="block max-w-[160px] truncate text-sm font-semibold text-textp">{displayName}</span>
                <span className="block text-xs capitalize text-texts">{user?.role}</span>
              </span>
              <Avatar src={avatar} name={displayName || "User"} className="h-9 w-9 rounded-full" />
            </Link>
          </div>
        </header>
        <VerifyEmailBanner />
        <main className="p-5 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
