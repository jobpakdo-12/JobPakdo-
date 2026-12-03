import React from "react";
import DashboardShell from "../components/DashboardShell";
import { employerNav } from "./employerNav";
import NotificationList from "../components/NotificationList";

export default function EmployerNotifications() {
  return (
    <DashboardShell nav={employerNav} title="Notifications">
      <NotificationList />
    </DashboardShell>
  );
}
