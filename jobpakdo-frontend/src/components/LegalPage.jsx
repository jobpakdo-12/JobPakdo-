import React, { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { useSeo } from "../hooks/useSeo";

/**
 * Legal document layout. Each section: { id?, heading, body: string | string[] | { list: string[] } items }.
 * Paragraph strings may contain **bold** markers.
 */
export default function LegalPage({ title, updated, intro, sections }) {
  const { hash } = useLocation();
  useSeo({ title, description: `${title} for JobPakdo.in` });

  useEffect(() => {
    if (!hash) return;
    const el = document.getElementById(hash.slice(1));
    if (el) setTimeout(() => el.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  }, [hash]);

  return (
    <div className="container-app py-12">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-h2m font-semibold text-textp md:text-h2">{title}</h1>
        {updated && <p className="mt-2 text-sm text-texts">Last updated: {updated}</p>}
        {intro && <p className="mt-6 text-[15px] leading-relaxed text-texts">{rich(intro)}</p>}

        <nav className="mt-8 rounded-card border border-borderc bg-white p-5" aria-label="Contents">
          <p className="text-xs font-semibold uppercase tracking-wide text-texts">Contents</p>
          <ol className="mt-3 grid gap-1.5 text-sm sm:grid-cols-2">
            {sections.map((s, i) => (
              <li key={s.heading}><a href={`#${s.id || `s${i + 1}`}`} className="text-primary hover:underline">{i + 1}. {s.heading}</a></li>
            ))}
          </ol>
        </nav>

        <div className="mt-10 space-y-9">
          {sections.map((s, i) => (
            <section key={s.heading} id={s.id || `s${i + 1}`} className="scroll-mt-24">
              <h2 className="text-lg font-semibold text-textp">{i + 1}. {s.heading}</h2>
              <div className="mt-2 space-y-3 text-[15px] leading-relaxed text-texts">
                {(Array.isArray(s.body) ? s.body : [s.body]).filter(Boolean).map((b, j) =>
                  b.list ? (
                    <ul key={j} className="list-disc space-y-1.5 pl-5">{b.list.filter(Boolean).map((li, k) => <li key={k}>{rich(li)}</li>)}</ul>
                  ) : (
                    <p key={j}>{rich(b)}</p>
                  )
                )}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}

function rich(text) {
  return String(text).split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith("**") ? <strong key={i} className="font-semibold text-textp">{part.slice(2, -2)}</strong> : part
  );
}
