import React from "react";
import { Link } from "react-router-dom";
import { Briefcase, Link2, MessageSquare, Camera, Users2, CirclePlay } from "lucide-react";
import { useSite, useCompanyName } from "../context/SiteContext";

const columns = [
  {
    title: "Company",
    links: [
      ["About", "/about"],
      ["Careers", "/careers", "careers"],
      ["Blog", "/blog"],
      ["Contact Us", "/contact"],
    ],
  },
  {
    title: "For Job Seekers",
    links: [
      ["Browse Jobs", "/jobs"],
      ["Companies", "/companies"],
      ["Career Tips", "/blog"],
      ["Premium", "/pricing"],
    ],
  },
  {
    title: "Support",
    links: [
      ["Help Center", "/help"],
      ["Grievance Redressal", "/terms#grievance"],
      ["Report an Issue", "/contact"],
    ],
  },
  {
    title: "Legal",
    links: [
      ["Privacy Policy", "/privacy"],
      ["Terms of Service", "/terms"],
      ["Cookie Policy", "/cookies"],
    ],
  },
];

export default function Footer() {
  const { settings } = useSite();
  const company = useCompanyName();
  const hasCareers = !!(settings.careers_company_id || settings.careers_email);
  // Social links appear only once the admin adds them (Admin → Settings → Company & Legal).
  const socials = [
    [Link2, settings.social_linkedin, "LinkedIn"],
    [MessageSquare, settings.social_twitter, "X (Twitter)"],
    [Camera, settings.social_instagram, "Instagram"],
    [Users2, settings.social_facebook, "Facebook"],
    [CirclePlay, settings.social_youtube, "YouTube"],
  ].filter(([, href]) => href);
  return (
    <footer className="border-t border-borderc bg-white">
      <div className="container-app py-14">
        <div className="grid grid-cols-2 gap-10 md:grid-cols-6">
          <div className="col-span-2 md:col-span-2">
            <Link to="/" className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white">
                <Briefcase size={18} strokeWidth={2.5} />
              </span>
              <span className="text-lg font-extrabold text-textp">
                JobPakdo<span className="text-primary">.in</span>
              </span>
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-texts">
              Find Jobs. Build Career. Hire Smarter. Jobs, internships, remote and gig work from reviewed employers across India.
            </p>
            {socials.length > 0 && <div className="mt-5 flex gap-3">
              {socials.map(([Icon, href, label], i) => (
                <a
                  key={i}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-borderc text-texts transition-colors hover:border-primary hover:text-primary"
                >
                  <Icon size={16} />
                </a>
              ))}
            </div>}
          </div>

          {columns.map((col) => (
            <div key={col.title}>
              <h4 className="text-sm font-semibold text-textp">{col.title}</h4>
              <ul className="mt-4 space-y-3">
                {col.links.filter(([, , flag]) => flag !== "careers" || hasCareers).map(([label, to]) => (
                  <li key={label}>
                    <Link to={to} className="text-sm text-texts hover:text-primary">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-borderc pt-6 sm:flex-row">
          <p className="text-xs text-texts">© {new Date().getFullYear()} {settings.company_legal_name ? company : "JobPakdo.in"}. All rights reserved.</p>
          <div className="flex gap-5 text-xs text-texts">
            <Link to="/privacy" className="hover:text-primary">Privacy</Link>
            <Link to="/terms" className="hover:text-primary">Terms</Link>
            <Link to="/cookies" className="hover:text-primary">Cookies</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
