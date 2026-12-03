import React from "react";
import { AlertCircle, RefreshCw } from "lucide-react";
import Button from "./Button";
import { Skeleton } from "./Misc";

export function Spinner({ className = "h-8 w-8" }) {
  return <div className={`animate-spin rounded-full border-2 border-primary-100 border-t-primary ${className}`} role="status" aria-label="Loading" />;
}

export function PageLoader() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <Spinner />
    </div>
  );
}

/** Inline error with a retry button. */
export function ErrorState({ error, onRetry, className = "" }) {
  return (
    <div className={`flex flex-col items-center justify-center rounded-card border border-red-100 bg-red-50/60 px-6 py-10 text-center ${className}`}>
      <AlertCircle size={26} className="text-red-500" />
      <p className="mt-3 text-sm font-medium text-red-700">{error?.message || "Something went wrong."}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" icon={RefreshCw} className="mt-4" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

/** Grid of card skeletons while lists load. */
export function CardSkeletons({ count = 4, className = "grid gap-5 sm:grid-cols-2", itemClass = "h-48" }) {
  return (
    <div className={className}>
      {Array.from({ length: count }, (_, i) => (
        <Skeleton key={i} className={`${itemClass} rounded-card`} />
      ))}
    </div>
  );
}

/**
 * Standard loading / error / content switch.
 *   <AsyncBlock loading={loading} error={error} onRetry={reload} skeleton={<CardSkeletons/>}>…</AsyncBlock>
 */
export function AsyncBlock({ loading, error, onRetry, skeleton, hasData = true, children }) {
  if (error && !hasData) return <ErrorState error={error} onRetry={onRetry} />;
  if (loading && !hasData) return skeleton || <div className="flex justify-center py-16"><Spinner /></div>;
  return children;
}
