import React from "react";
import { Link } from "react-router-dom";
import { Briefcase, ShieldCheck, BellRing, CalendarCheck } from "lucide-react";

const points = [
  [ShieldCheck, "Employers are reviewed by our team, and every job post is moderated"],
  [BellRing, "Job alerts by email when new jobs match your skills"],
  [CalendarCheck, "Track applications live — shortlist, interview and offer"],
];

export default function AuthLayout({ children, title, subtitle }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="flex flex-col justify-center px-6 py-12 sm:px-12 lg:px-20">
        <div className="mx-auto w-full max-w-sm">
          <Link to="/" className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white">
              <Briefcase size={18} strokeWidth={2.5} />
            </span>
            <span className="text-lg font-extrabold text-textp">JobPakdo<span className="text-primary">.in</span></span>
          </Link>
          <h1 className="mt-8 text-h3m font-semibold text-textp">{title}</h1>
          {subtitle && <p className="mt-1.5 text-sm text-texts">{subtitle}</p>}
          <div className="mt-8">{children}</div>
        </div>
      </div>

      <div className="relative hidden overflow-hidden bg-gradient-to-br from-primary to-primary-dark lg:flex lg:flex-col lg:justify-center lg:px-16">
        {/* Decorative grid pattern (no external images) */}
        <svg className="absolute inset-0 h-full w-full opacity-[0.08]" aria-hidden="true">
          <defs>
            <pattern id="auth-grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M40 0H0V40" fill="none" stroke="#fff" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#auth-grid)" />
        </svg>
        <div className="relative">
          <h2 className="text-h2m font-semibold text-white">Find jobs. Build your career. Hire smarter.</h2>
          <div className="mt-10 space-y-6">
            {points.map(([Icon, text]) => (
              <div key={text} className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white">
                  <Icon size={17} />
                </span>
                <p className="text-[15px] text-primary-100">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
