import React from "react";
import { Crown } from "lucide-react";

export default function PremiumBadge({ className = "" }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-pill bg-accent/10 px-2 py-0.5 text-[11px] font-semibold text-accent ${className}`} title="Premium member">
      <Crown size={11} /> Premium
    </span>
  );
}
