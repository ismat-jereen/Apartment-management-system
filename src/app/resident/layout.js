// src/app/resident/layout.js
// Wraps every page under /resident. requireResident() makes sure only an
// approved, logged-in resident can see these pages.

import { requireResident } from "@/lib/auth";
import DashboardShell from "@/components/layout/DashboardShell";

const RESIDENT_NAV = [
  { href: "/resident", label: "Dashboard", icon: "dashboard" },
  { href: "/resident/flat", label: "My Flat", icon: "home" },
  { href: "/resident/bills", label: "Bills & Payments", icon: "bills" },
  { href: "/resident/maintenance", label: "Maintenance", icon: "maintenance" },
  { href: "/resident/notices", label: "Notices", icon: "notices" },
];

export default async function ResidentLayout({ children }) {
  const user = await requireResident();
  return (
    <DashboardShell navItems={RESIDENT_NAV} user={user} roleLabel="Resident panel">
      {children}
    </DashboardShell>
  );
}
