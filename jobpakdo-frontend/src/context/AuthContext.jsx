import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { api, tokenStore } from "../lib/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [initializing, setInitializing] = useState(!!tokenStore.get());
  const [counts, setCounts] = useState({ notifications: 0, messages: 0 });
  const pollRef = useRef(null);

  const refreshUser = useCallback(async () => {
    if (!tokenStore.get()) {
      setUser(null);
      return null;
    }
    try {
      const res = await api.get("/me");
      setUser(res.data);
      return res.data;
    } catch (e) {
      if (e.status === 401 || e.status === 403) {
        tokenStore.clear();
        setUser(null);
      }
      return null;
    }
  }, []);

  const refreshCounts = useCallback(async () => {
    if (!tokenStore.get()) return;
    try {
      const res = await api.get("/notifications/unread-count");
      setCounts(res.data || { notifications: 0, messages: 0 });
    } catch { /* non-critical */ }
  }, []);

  // Restore the session on first load.
  useEffect(() => {
    let alive = true;
    (async () => {
      if (tokenStore.get()) await refreshUser();
      if (alive) setInitializing(false);
    })();
    return () => { alive = false; };
  }, [refreshUser]);

  // Token expired / revoked anywhere in the app → sign out locally.
  useEffect(() => {
    const onExpired = () => {
      tokenStore.clear();
      setUser(null);
    };
    window.addEventListener("auth:expired", onExpired);
    return () => window.removeEventListener("auth:expired", onExpired);
  }, []);

  // Poll unread counts while signed in.
  useEffect(() => {
    clearInterval(pollRef.current);
    if (!user) {
      setCounts({ notifications: 0, messages: 0 });
      return;
    }
    refreshCounts();
    pollRef.current = setInterval(refreshCounts, 60000);
    return () => clearInterval(pollRef.current);
  }, [user, refreshCounts]);

  const login = useCallback(async ({ email, password, remember }) => {
    const res = await api.post("/login", { email, password, remember: !!remember });
    tokenStore.set(res.data.token, !!remember);
    setUser(res.data.user);
    return res.data.user;
  }, []);

  const register = useCallback(async (payload) => {
    const res = await api.post("/register", payload);
    tokenStore.set(res.data.token, true);
    setUser(res.data.user);
    return res.data.user;
  }, []);

  const logout = useCallback(async () => {
    try { await api.post("/logout"); } catch { /* token may already be invalid */ }
    tokenStore.clear();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      initializing,
      isAuthenticated: !!user,
      role: user?.role || null,
      counts,
      login,
      register,
      logout,
      refreshUser,
      refreshCounts,
      setUser,
    }),
    [user, initializing, counts, login, register, logout, refreshUser, refreshCounts]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
