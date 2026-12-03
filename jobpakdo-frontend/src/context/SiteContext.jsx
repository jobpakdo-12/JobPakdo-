import React, { createContext, useContext, useEffect, useState } from "react";
import { api } from "../lib/api";

/** Public platform settings (company details, legal identity, ads, payments) loaded once per visit. */
const SiteContext = createContext({ settings: {}, loaded: false });

export function SiteProvider({ children }) {
  const [state, setState] = useState({ settings: {}, loaded: false });

  useEffect(() => {
    let alive = true;
    api.get("/settings/public")
      .then((res) => alive && setState({ settings: res.data || {}, loaded: true }))
      .catch(() => alive && setState({ settings: {}, loaded: true }));
    return () => { alive = false; };
  }, []);

  return <SiteContext.Provider value={state}>{children}</SiteContext.Provider>;
}

export const useSite = () => useContext(SiteContext);

/** Name to show for the operating company (legal name if set, otherwise the site name). */
export function useCompanyName() {
  const { settings } = useSite();
  return settings.company_legal_name || settings.site_name || "JobPakdo";
}
