import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Menu, X, Briefcase, Bell, MessageSquare, LayoutDashboard, LogOut, User as UserIcon } from "lucide-react";
import Button from "./ui/Button";
import { Avatar } from "./ui/Avatar";
import { useAuth } from "../context/AuthContext";
import { isAdminRole, dashboardPathFor } from "../lib/format";

const navLinks = [
  { label: "Jobs", to: "/jobs" },
  { label: "Companies", to: "/companies" },
  { label: "Feed", to: "/feed" },
  { label: "Career Tips", to: "/blog" },
  { label: "Pricing", to: "/pricing" },
];

const notificationsPath = (role) =>
  ({ seeker: "/seeker/notifications", employer: "/employer/notifications", admin: "/admin/dashboard", super_admin: "/admin/dashboard" }[role] || "/");

export default function Header() {
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const menuRef = useRef(null);
  const loc = useLocation();
  const navigate = useNavigate();
  const { user, counts, logout } = useAuth();

  useEffect(() => {
    const close = (e) => menuRef.current && !menuRef.current.contains(e.target) && setMenu(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  useEffect(() => {
    setOpen(false);
    setMenu(false);
  }, [loc.pathname]);

  const doLogout = async () => {
    await logout();
    navigate("/");
  };

  const displayName = user?.role === "employer" && user?.company?.name ? user.company.name : user?.name;
  const avatar = user?.role === "employer" ? user?.company?.logo_url : user?.avatar_url;

  return (
    <header className="sticky top-0 z-40 border-b border-borderc bg-white/90 backdrop-blur-md">
      <div className="container-app flex h-16 items-center justify-between">
        <Link to="/" className="flex items-center gap-2 shrink-0">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white">
            <Briefcase size={18} strokeWidth={2.5} />
          </span>
          <span className="text-lg font-extrabold tracking-tight text-textp">
            JobPakdo<span className="text-primary">.in</span>
          </span>
        </Link>

        <nav className="hidden lg:flex items-center gap-8">
          {navLinks.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className={`text-[15px] font-medium transition-colors hover:text-primary ${
                loc.pathname === l.to ? "text-primary" : "text-texts"
              }`}
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="hidden lg:flex items-center gap-3">
          {user ? (
            <>
              {!isAdminRole(user.role) && (
                <Link to="/messages" className="relative flex h-10 w-10 items-center justify-center rounded-full text-texts hover:bg-slate-100" aria-label="Messages">
                  <MessageSquare size={19} />
                  {counts.messages > 0 && <span className="absolute right-1.5 top-1.5 min-w-[16px] rounded-full bg-accent px-1 text-center text-[10px] font-bold leading-4 text-white">{counts.messages}</span>}
                </Link>
              )}
              <Link to={notificationsPath(user.role)} className="relative flex h-10 w-10 items-center justify-center rounded-full text-texts hover:bg-slate-100" aria-label="Notifications">
                <Bell size={19} />
                {counts.notifications > 0 && <span className="absolute right-1.5 top-1.5 min-w-[16px] rounded-full bg-accent px-1 text-center text-[10px] font-bold leading-4 text-white">{counts.notifications}</span>}
              </Link>
              <div className="relative" ref={menuRef}>
                <button onClick={() => setMenu((m) => !m)} aria-label="Account menu" aria-expanded={menu}>
                  <Avatar src={avatar} name={displayName} className="h-9 w-9 rounded-full border border-borderc" />
                </button>
                {menu && (
                  <div className="absolute right-0 mt-2 w-56 rounded-card border border-borderc bg-white p-2 shadow-lift animate-fadeUp">
                    <div className="px-3 py-2">
                      <p className="truncate text-sm font-semibold text-textp">{displayName}</p>
                      <p className="truncate text-xs text-texts">{user.email}</p>
                    </div>
                    <div className="my-1 h-px bg-borderc" />
                    <MenuLink to={dashboardPathFor(user.role)} icon={LayoutDashboard}>Dashboard</MenuLink>
                    {user.role === "seeker" && <MenuLink to={`/profile/${user.id}`} icon={UserIcon}>My Profile</MenuLink>}
                    <button onClick={doLogout} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50">
                      <LogOut size={16} /> Log out
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <Button as={Link} to="/login" variant="ghost" size="md">Login</Button>
              <Button as={Link} to="/register" variant="primary" size="md">Register</Button>
            </>
          )}
        </div>

        <button className="lg:hidden text-textp" onClick={() => setOpen(!open)} aria-label="Toggle menu">
          {open ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {open && (
        <div className="lg:hidden border-t border-borderc bg-white px-5 py-4 animate-fadeUp">
          <nav className="flex flex-col gap-4">
            {navLinks.map((l) => (
              <Link key={l.to} to={l.to} className="text-[15px] font-medium text-texts">{l.label}</Link>
            ))}
            {user ? (
              <div className="mt-2 flex gap-3">
                <Button as={Link} to={dashboardPathFor(user.role)} variant="secondary" size="md" fullWidth>Dashboard</Button>
                <Button variant="danger" size="md" fullWidth onClick={doLogout}>Log out</Button>
              </div>
            ) : (
              <div className="mt-2 flex gap-3">
                <Button as={Link} to="/login" variant="secondary" size="md" fullWidth>Login</Button>
                <Button as={Link} to="/register" variant="primary" size="md" fullWidth>Register</Button>
              </div>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}

function MenuLink({ to, icon: Icon, children }) {
  return (
    <Link to={to} className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-textp hover:bg-slate-100">
      <Icon size={16} className="text-texts" /> {children}
    </Link>
  );
}
