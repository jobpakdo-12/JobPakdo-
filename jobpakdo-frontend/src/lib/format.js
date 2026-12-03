export const inr = (n) =>
  n === null || n === undefined ? "—" : `₹${Number(n).toLocaleString("en-IN")}`;

export const compact = (n) => {
  const v = Number(n) || 0;
  if (v >= 10000000) return `${(v / 10000000).toFixed(1).replace(/\.0$/, "")}Cr`;
  if (v >= 100000) return `${(v / 100000).toFixed(1).replace(/\.0$/, "")}L`;
  if (v >= 1000) return `${(v / 1000).toFixed(1).replace(/\.0$/, "")}K`;
  return String(v);
};

export const number = (n) => (Number(n) || 0).toLocaleString("en-IN");

/** Application status → Badge tone */
export const appStatusTone = {
  "Under Review": "primary",
  New: "primary",
  Shortlisted: "success",
  Interview: "warning",
  Offer: "success",
  Hired: "success",
  Rejected: "danger",
};

export const APPLICATION_STATUSES = [
  { key: "pending", label: "Under Review" },
  { key: "shortlisted", label: "Shortlisted" },
  { key: "interview", label: "Interview" },
  { key: "offer", label: "Offer" },
  { key: "hired", label: "Hired" },
  { key: "rejected", label: "Rejected" },
];

export const JOB_TYPES = ["Full-time", "Part-time", "Internship", "Gig", "Contract"];

export const isAdminRole = (role) => role === "admin" || role === "super_admin";

export const localReturnPath = (value) =>
  /^\/(?![/\\])[^\\\s]*$/.test(value ?? "") ? value : null;

export const jobReturnPath = (value) => {
  const next = localReturnPath(value);
  return /^\/jobs\/\d+(?:[?#]|$)/.test(next ?? "") ? next : null;
};

export const dashboardPathFor = (role) =>
  ({ admin: "/admin/dashboard", super_admin: "/admin/dashboard", employer: "/employer/dashboard", seeker: "/seeker/dashboard" }[role] || "/");

/** "a, b , c" → ["a","b","c"] */
export const splitList = (s) =>
  String(s || "")
    .split(/[\n,]/)
    .map((x) => x.trim())
    .filter(Boolean);

/** Turn an ISO date into the value format of <input type="datetime-local"> */
export const toLocalInput = (iso) => {
  const d = iso ? new Date(iso) : new Date(Date.now() + 86400000);
  const pad = (x) => String(x).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
