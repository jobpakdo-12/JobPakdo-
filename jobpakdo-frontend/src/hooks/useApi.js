import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../lib/api";

/**
 * Fetch a GET endpoint and keep { data, meta, loading, error } in state.
 *   const { data, loading, error, reload, setData } = useApi("/jobs", { q, page });
 * Pass path = null to skip fetching (e.g. until a dependency is ready).
 * The full JSON envelope is available as `response` (for extra meta fields).
 */
export function useApi(path, params, { keepPrevious = true } = {}) {
  const [state, setState] = useState({ data: null, meta: null, response: null, loading: !!path, error: null });
  const paramsKey = JSON.stringify(params || {});
  const ctrl = useRef(null);

  const load = useCallback(async () => {
    if (!path) {
      setState((s) => ({ ...s, loading: false }));
      return;
    }
    ctrl.current?.abort();
    const c = new AbortController();
    ctrl.current = c;
    setState((s) => ({ ...s, loading: true, error: null, ...(keepPrevious ? {} : { data: null }) }));
    try {
      const res = await api.get(path, JSON.parse(paramsKey), { signal: c.signal });
      if (!c.signal.aborted) setState({ data: res?.data ?? null, meta: res?.meta ?? null, response: res, loading: false, error: null });
    } catch (e) {
      if (e.name === "AbortError") return;
      setState((s) => ({ ...s, loading: false, error: e }));
    }
  }, [path, paramsKey, keepPrevious]);

  useEffect(() => {
    load();
    return () => ctrl.current?.abort();
  }, [load]);

  const setData = useCallback((updater) => {
    setState((s) => ({ ...s, data: typeof updater === "function" ? updater(s.data) : updater }));
  }, []);

  return { ...state, reload: load, setData };
}

/**
 * Wrap a mutating call with a "busy" flag and toast feedback.
 *   const [run, busy] = useAction();
 *   run(() => api.post(...), { success: "Saved" })
 */
export function useAsync() {
  const [busy, setBusy] = useState(false);
  const run = useCallback(async (fn) => {
    setBusy(true);
    try {
      return await fn();
    } finally {
      setBusy(false);
    }
  }, []);
  return [run, busy];
}
