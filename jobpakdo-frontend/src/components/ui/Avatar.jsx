import React, { useState } from "react";

const PALETTE = [
  "#2563EB", "#7C3AED", "#DB2777", "#DC2626", "#D97706",
  "#059669", "#0891B2", "#4F46E5", "#EA580C", "#0D9488",
];

function hashColor(str = "") {
  let hash = 0;
  for (let i = 0; i < str.length; i++) hash = str.charCodeAt(i) + ((hash << 5) - hash);
  return PALETTE[Math.abs(hash) % PALETTE.length];
}

function getInitials(name = "") {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

/**
 * Company / brand mark rendered as generated initials on a deterministic color.
 * Deliberately has zero external network dependency (no logo API, no CDN) so it
 * can never show a broken image — unlike third-party logo services (e.g. Clearbit),
 * which are unreliable to hotlink and frequently blocked or rate-limited.
 */
export function CompanyLogo({ name, className = "", textClassName = "text-sm" }) {
  return (
    <div
      role="img"
      aria-label={name}
      title={name}
      className={`flex shrink-0 items-center justify-center font-bold text-white ${className}`}
      style={{ backgroundColor: hashColor(name) }}
    >
      <span className={textClassName}>{getInitials(name)}</span>
    </div>
  );
}

/**
 * Person avatar. Tries the given photo URL first; if it 404s, is blocked by the
 * network, or the service goes down, falls back to a generated-initials mark
 * instead of a broken-image icon.
 */
export function Avatar({ src, name, className = "", textClassName = "text-sm" }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return <CompanyLogo name={name} className={className} textClassName={textClassName} />;
  }

  return (
    <img
      src={src}
      alt={name}
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
}
