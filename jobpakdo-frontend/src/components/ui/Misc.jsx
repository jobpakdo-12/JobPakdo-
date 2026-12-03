import React, { useState } from "react";
import { ChevronDown, X, TrendingUp, TrendingDown } from "lucide-react";

export function Badge({ children, tone = "primary", className = "" }) {
  const tones = {
    primary: "bg-primary-50 text-primary-700",
    accent: "bg-orange-50 text-accent",
    success: "bg-emerald-50 text-emerald-600",
    warning: "bg-amber-50 text-amber-600",
    danger: "bg-red-50 text-red-600",
    neutral: "bg-slate-100 text-texts",
  };
  return (
    <span className={`inline-flex items-center gap-1 rounded-pill px-2.5 py-1 text-xs font-semibold ${tones[tone]} ${className}`}>
      {children}
    </span>
  );
}

export function Chip({ children, onRemove, active, onClick, className = "" }) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-pill border px-3.5 py-1.5 text-sm font-medium transition-colors
      ${active ? "border-primary bg-primary-50 text-primary-700" : "border-borderc bg-white text-texts hover:border-primary hover:text-primary"} ${className}`}
    >
      {children}
      {onRemove && (
        <X size={13} onClick={(e) => { e.stopPropagation(); onRemove(); }} className="hover:text-red-500" />
      )}
    </button>
  );
}

export function StatCard({ label, value, delta, deltaTone = "success", icon: Icon }) {
  return (
    <div className="rounded-card border border-borderc bg-white p-5 shadow-softer transition-shadow hover:shadow-soft">
      <div className="flex items-start justify-between">
        <p className="text-sm font-medium text-texts">{label}</p>
        {Icon && (
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-50 text-primary">
            <Icon size={18} />
          </span>
        )}
      </div>
      <p className="mt-2 text-3xl font-bold text-textp">{value}</p>
      {delta && (
        <p className={`mt-1.5 flex items-center gap-1 text-xs font-semibold ${deltaTone === "success" ? "text-emerald-600" : "text-red-500"}`}>
          {deltaTone === "success" ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
          {delta}
        </p>
      )}
    </div>
  );
}

export function Tabs({ tabs, active, onChange }) {
  return (
    <div className="flex gap-6 border-b border-borderc overflow-x-auto no-scrollbar">
      {tabs.map((t) => (
        <button
          key={t}
          onClick={() => onChange(t)}
          className={`relative whitespace-nowrap pb-3 text-sm font-semibold transition-colors
          ${active === t ? "text-primary" : "text-texts hover:text-textp"}`}
        >
          {t}
          {active === t && (
            <span className="absolute bottom-0 left-0 h-0.5 w-full rounded-full bg-primary transition-all duration-200" />
          )}
        </button>
      ))}
    </div>
  );
}

export function Accordion({ items }) {
  const [open, setOpen] = useState(0);
  return (
    <div className="divide-y divide-borderc rounded-card border border-borderc bg-white">
      {items.map((it, i) => (
        <div key={i}>
          <button
            onClick={() => setOpen(open === i ? -1 : i)}
            className="flex w-full items-center justify-between px-5 py-4 text-left"
          >
            <span className="text-[15px] font-semibold text-textp">{it.q}</span>
            <ChevronDown
              size={18}
              className={`shrink-0 text-texts transition-transform duration-200 ${open === i ? "rotate-180 text-primary" : ""}`}
            />
          </button>
          <div
            className={`grid overflow-hidden transition-all duration-200 ${open === i ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
          >
            <div className="overflow-hidden px-5 pb-4 text-sm leading-relaxed text-texts">{it.a}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function Tooltip({ children, label }) {
  return (
    <span className="group relative inline-flex">
      {children}
      <span className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-textp px-2.5 py-1.5 text-xs font-medium text-white opacity-0 shadow-lift transition-opacity duration-150 group-hover:opacity-100">
        {label}
      </span>
    </span>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-card border border-dashed border-borderc bg-white/60 px-6 py-16 text-center">
      {Icon && (
        <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-50 text-primary">
          <Icon size={26} />
        </span>
      )}
      <h3 className="text-base font-semibold text-textp">{title}</h3>
      {description && <p className="mt-1.5 max-w-sm text-sm text-texts">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Skeleton({ className = "" }) {
  return <div className={`skeleton animate-shimmer rounded-lg ${className}`} />;
}

export function Toast({ tone = "success", message, onClose }) {
  const tones = {
    success: "border-emerald-200 bg-emerald-50 text-emerald-700",
    error: "border-red-200 bg-red-50 text-red-700",
    info: "border-primary-100 bg-primary-50 text-primary-700",
  };
  return (
    <div className={`flex items-center justify-between gap-4 rounded-xl border px-4 py-3 shadow-lift animate-fadeUp ${tones[tone]}`}>
      <span className="text-sm font-medium">{message}</span>
      {onClose && (
        <button onClick={onClose} className="text-current opacity-60 hover:opacity-100">
          <X size={15} />
        </button>
      )}
    </div>
  );
}

export function Pagination({ page, total, onChange }) {
  if (total <= 1) return null;
  // Show first, last, and a window around the current page.
  const pages = [];
  for (let p = 1; p <= total; p++) {
    if (p === 1 || p === total || Math.abs(p - page) <= 1) pages.push(p);
    else if (pages[pages.length - 1] !== "…") pages.push("…");
  }
  return (
    <div className="flex items-center justify-center gap-1.5">
      <button type="button"
        disabled={page === 1}
        onClick={() => onChange(page - 1)}
        className="rounded-lg px-3 py-2 text-sm font-medium text-texts hover:bg-slate-100 disabled:opacity-40"
      >
        Prev
      </button>
      {pages.map((p, i) =>
        p === "…" ? (
          <span key={`gap-${i}`} className="px-1 text-sm text-texts">…</span>
        ) : (
          <button type="button"
            key={p}
            onClick={() => onChange(p)}
            aria-current={p === page ? "page" : undefined}
            className={`h-9 w-9 rounded-lg text-sm font-semibold transition-colors
            ${p === page ? "bg-primary text-white" : "text-texts hover:bg-slate-100"}`}
          >
            {p}
          </button>
        )
      )}
      <button type="button"
        disabled={page === total}
        onClick={() => onChange(page + 1)}
        className="rounded-lg px-3 py-2 text-sm font-medium text-texts hover:bg-slate-100 disabled:opacity-40"
      >
        Next
      </button>
    </div>
  );
}

export function Modal({ open, onClose, title, children, footer, size = "md" }) {
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && onClose?.();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  const width = { md: "max-w-md", lg: "max-w-2xl", xl: "max-w-4xl" }[size] || "max-w-md";
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-textp/40 backdrop-blur-sm p-4 animate-fadeUp"
      onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className={`flex max-h-[92vh] w-full ${width} flex-col rounded-card bg-white shadow-lift`}>
        <div className="flex items-center justify-between border-b border-borderc px-6 py-4">
          <h3 className="text-base font-semibold text-textp">{title}</h3>
          <button onClick={onClose} className="text-texts hover:text-textp" aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <div className="overflow-y-auto px-6 py-5">{children}</div>
        {footer && <div className="flex justify-end gap-3 border-t border-borderc px-6 py-4">{footer}</div>}
      </div>
    </div>
  );
}
