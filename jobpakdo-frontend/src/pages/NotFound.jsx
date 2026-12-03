import React from "react";
import { Link } from "react-router-dom";
import { SearchX } from "lucide-react";
import Button from "../components/ui/Button";

export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-6 py-20 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-50 text-primary">
        <SearchX size={28} />
      </span>
      <p className="mt-6 text-sm font-semibold uppercase tracking-wide text-primary">404 Error</p>
      <h1 className="mt-2 text-h2m font-semibold text-textp md:text-h2">Page not found</h1>
      <p className="mt-3 max-w-sm text-[15px] text-texts">
        The page you're looking for doesn't exist or may have been moved.
      </p>
      <div className="mt-8 flex gap-3">
        <Button as={Link} to="/" size="md">Back to Home</Button>
        <Button as={Link} to="/jobs" variant="secondary" size="md">Browse Jobs</Button>
      </div>
    </div>
  );
}
