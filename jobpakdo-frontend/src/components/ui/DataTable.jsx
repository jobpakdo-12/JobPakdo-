import React from "react";
import { Badge } from "./Misc";

/**
 * Generic dashboard data table.
 * columns: [{ key, label, render?(row) }]
 * rows: array of objects
 */
export default function DataTable({ columns, rows, actions, emptyLabel = "No records found" }) {
  if (!rows.length) {
    return (
      <div className="rounded-card border border-dashed border-borderc bg-white/60 p-10 text-center text-sm text-texts">
        {emptyLabel}
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-card border border-borderc bg-white shadow-softer">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-borderc text-xs text-texts">
            {columns.map((c) => (
              <th key={c.key} className="whitespace-nowrap px-5 py-3 font-medium">{c.label}</th>
            ))}
            {actions && <th className="px-5 py-3 font-medium">Actions</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-borderc">
          {rows.map((row, i) => (
            <tr key={row.id ?? i} className="transition-colors hover:bg-slate-50/60">
              {columns.map((c) => (
                <td key={c.key} className="whitespace-nowrap px-5 py-3.5 text-textp">
                  {c.render ? c.render(row) : row[c.key]}
                </td>
              ))}
              {actions && <td className="whitespace-nowrap px-5 py-3.5">{actions(row)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function StatusBadge({ status }) {
  const tone = {
    Active: "success", Verified: "primary", Approved: "success", Live: "success",
    "Under Review": "warning", Pending: "warning", Paused: "neutral",
    Suspended: "danger", Rejected: "danger", Expired: "danger", Flagged: "danger",
    Draft: "neutral", Closed: "neutral", Removed: "danger", Cancelled: "neutral",
    New: "primary", Resolved: "success", Published: "success", Shortlisted: "success",
    Interview: "warning", Offer: "success", Hired: "success",
  }[status] || "neutral";
  return <Badge tone={tone}>{status}</Badge>;
}
