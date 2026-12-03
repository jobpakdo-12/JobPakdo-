import { useEffect } from "react";

const DEFAULT_TITLE = "JobPakdo.in — Find Jobs. Build Career. Hire Smarter.";
const DEFAULT_DESC = "Find genuine jobs, internships, remote work and gig opportunities from verified employers across India.";

function setMeta(attr, key, content) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!content) {
    el?.remove();
    return;
  }
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

/**
 * Per-page title, description, canonical URL, Open Graph tags and optional JSON-LD structured data.
 *   useSeo({ title: "Jobs in Pune", description: "...", jsonLd: {...} })
 */
export function useSeo({ title, description, image, jsonLd, noindex } = {}) {
  const ld = jsonLd ? JSON.stringify(jsonLd) : "";
  useEffect(() => {
    const fullTitle = title ? `${title} | JobPakdo` : DEFAULT_TITLE;
    const desc = (description || DEFAULT_DESC).replace(/\s+/g, " ").slice(0, 160);
    document.title = fullTitle;
    setMeta("name", "description", desc);
    setMeta("property", "og:title", fullTitle);
    setMeta("property", "og:description", desc);
    setMeta("property", "og:url", window.location.href.split("#")[0]);
    setMeta("property", "og:image", image);
    setMeta("name", "robots", noindex ? "noindex, nofollow" : "index, follow");

    let canonical = document.head.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.rel = "canonical";
      document.head.appendChild(canonical);
    }
    canonical.href = window.location.origin + window.location.pathname;

    let script = null;
    if (ld) {
      script = document.createElement("script");
      script.type = "application/ld+json";
      script.dataset.seo = "1";
      script.textContent = ld;
      document.head.appendChild(script);
    }
    return () => {
      script?.remove();
      document.title = DEFAULT_TITLE;
    };
  }, [title, description, image, ld, noindex]);
}
