import React, { useState } from "react";
import DashboardShell from "../components/DashboardShell";
import { employerNav } from "./employerNav";
import { Tabs } from "../components/ui/Misc";
import { AccountForm, PreferencesForm, SecurityForm, PrivacyForm } from "../components/AccountSettings";

export default function EmployerSettings() {
  const [tab, setTab] = useState("Account");

  return (
    <DashboardShell nav={employerNav} title="Settings">
      <Tabs tabs={["Account", "Notifications", "Security", "Privacy"]} active={tab} onChange={setTab} />
      <div className="mt-6 max-w-xl rounded-card border border-borderc bg-white p-6 shadow-softer">
        {tab === "Account" && <AccountForm nameLabel="HR contact name" emailLabel="Work email" />}
        {tab === "Notifications" && (
          <PreferencesForm options={[["new_applications", "Email me when someone applies"], ["weekly_digest", "Weekly hiring summary email"], ["marketing", "Product news and tips"]]} />
        )}
        {tab === "Security" && <SecurityForm />}
        {tab === "Privacy" && <PrivacyForm />}
      </div>
    </DashboardShell>
  );
}
