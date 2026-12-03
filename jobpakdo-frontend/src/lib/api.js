/**
 * Thin fetch wrapper for the JobPakdo Laravel API.
 * - Adds the Bearer token automatically
 * - Sends JSON, or FormData when a body contains File/Blob values
 * - Normalises every error into ApiError { message, status, errors }
 * - Emits "auth:expired" on 401 so the AuthContext can sign the user out
 */
export const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:8000/api").replace(/\/+$/, "");

const TOKEN_KEY = "jp_token";

export const tokenStore = {
  get() {
    try { return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY); } catch { return null; }
  },
  set(token, remember = true) {
    try {
      localStorage.removeItem(TOKEN_KEY);
      sessionStorage.removeItem(TOKEN_KEY);
      (remember ? localStorage : sessionStorage).setItem(TOKEN_KEY, token);
    } catch { /* storage unavailable */ }
  },
  clear() {
    try { localStorage.removeItem(TOKEN_KEY); sessionStorage.removeItem(TOKEN_KEY); } catch { /* ignore */ }
  },
};

export class ApiError extends Error {
  constructor(message, status = 0, errors = {}, data = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors || {};
    this.data = data;
  }
  /** First validation message for a field, e.g. err.field("email") */
  field(name) {
    const v = this.errors?.[name];
    return Array.isArray(v) ? v[0] : v;
  }
}

function hasFile(obj) {
  return obj && typeof obj === "object" && Object.values(obj).some((v) => v instanceof Blob);
}

function toFormData(obj) {
  const fd = new FormData();
  Object.entries(obj).forEach(([k, v]) => {
    if (v === undefined || v === null) return;
    if (typeof v === "boolean") fd.append(k, v ? "1" : "0");
    else if (Array.isArray(v)) v.forEach((item) => fd.append(`${k}[]`, item));
    else fd.append(k, v);
  });
  return fd;
}

function buildQuery(params) {
  if (!params) return "";
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === null || v === "" || (Array.isArray(v) && !v.length)) return;
    q.set(k, Array.isArray(v) ? v.join(",") : String(v));
  });
  const s = q.toString();
  return s ? `?${s}` : "";
}

async function request(method, path, { body, params, signal, raw = false } = {}) {
  const headers = { Accept: "application/json" };
  const token = tokenStore.get();
  if (token) headers.Authorization = `Bearer ${token}`;

  let payload;
  if (body !== undefined) {
    if (body instanceof FormData) payload = body;
    else if (hasFile(body)) payload = toFormData(body);
    else {
      headers["Content-Type"] = "application/json";
      payload = JSON.stringify(body);
    }
  }

  let res;
  try {
    res = await fetch(`${API_URL}${path}${buildQuery(params)}`, { method, headers, body: payload, signal });
  } catch (e) {
    if (e.name === "AbortError") throw e;
    throw new ApiError("Can't reach the server. Check your internet connection and try again.", 0);
  }

  if (raw && res.ok) return res;

  let data = null;
  const text = await res.text();
  if (text) {
    try { data = JSON.parse(text); } catch { data = null; }
  }

  if (!res.ok) {
    if (res.status === 401 && token) window.dispatchEvent(new CustomEvent("auth:expired"));
    if (res.status === 503 && data?.maintenance) window.dispatchEvent(new CustomEvent("app:maintenance", { detail: data.message }));
    const fallback = {
      401: "Please log in to continue.",
      403: "You don't have permission to do that.",
      404: "We couldn't find what you were looking for.",
      419: "Your session expired. Please refresh the page.",
      429: "Too many attempts. Please wait a moment and try again.",
    }[res.status] || "Something went wrong. Please try again.";
    throw new ApiError(data?.message || fallback, res.status, data?.errors, data);
  }

  return data;
}

export const api = {
  get: (path, params, opts) => request("GET", path, { params, ...opts }),
  post: (path, body, opts) => request("POST", path, { body, ...opts }),
  put: (path, body, opts) => request("PUT", path, { body, ...opts }),
  patch: (path, body, opts) => request("PATCH", path, { body, ...opts }),
  delete: (path, opts) => request("DELETE", path, opts), // opts.body supported (e.g. password confirmation)

  /** Download a protected file (resume etc.) and trigger the browser "save" dialog. */
  async download(path, fallbackName = "download") {
    const res = await request("GET", path, { raw: true });
    const blob = await res.blob();
    const cd = res.headers.get("Content-Disposition") || "";
    const match = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(cd);
    const name = match ? decodeURIComponent(match[1]) : fallbackName;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  },
};
