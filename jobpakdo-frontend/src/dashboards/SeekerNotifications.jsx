import React from "react";
import DashboardShell from "../components/DashboardShell";
import { seekerNav } from "./seekerNav";
import NotificationList from "../components/NotificationList";

export default function SeekerNotifications() {
  return (
    <DashboardShell nav={seekerNav} title="Notifications">
      <NotificationList />
    </DashboardShell>
  );
}
