import React from "react";
import { Navigate, useLocation, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { dashboardPathFor, jobReturnPath, localReturnPath } from "../lib/format";
import { PageLoader } from "./ui/State";

/** Protects a route. roles = ["employer"] limits it to those roles. */
export default function RequireAuth({ roles, children }) {
  const { user, initializing } = useAuth();
  const loc = useLocation();

  if (initializing) return <PageLoader />;
  if (!user) {
    const next = encodeURIComponent(loc.pathname + loc.search);
    return <Navigate to={`/login?next=${next}`} replace />;
  }
  if (roles && !roles.includes(user.role)) {
    return <Navigate to={dashboardPathFor(user.role)} replace />;
  }
  return children;
}

/** Login and signup retain the return destination when a session starts. */
export function GuestOnly({ children }) {
  const { user, initializing } = useAuth();
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  if (initializing) return <PageLoader />;
  if (user) {
    const requestedPath = params.get("next");
    const next = pathname === "/login"
      ? localReturnPath(requestedPath)
      : pathname === "/register" && user.role === "seeker" ? jobReturnPath(requestedPath) : null;
    return <Navigate to={next ?? dashboardPathFor(user.role)} replace />;
  }
  return children;
}
