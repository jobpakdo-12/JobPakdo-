import React from "react";
import { RefreshCw } from "lucide-react";

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    // In production, wire this to your error-tracking service (Sentry, etc.)
    console.error("JobPakdo UI error:", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-bg px-6 text-center">
          <h1 className="text-h3m font-semibold text-textp">Something went wrong</h1>
          <p className="mt-2 max-w-sm text-sm text-texts">
            We hit an unexpected error. Please refresh the page — if the problem continues, contact support.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="mt-6 inline-flex items-center gap-2 rounded-pill bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark"
          >
            <RefreshCw size={15} /> Reload Page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
