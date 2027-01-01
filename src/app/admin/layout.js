// src/app/admin/layout.js
// Wraps every page under /admin. requireAdmin() runs on the server for every
// admin page, so residents and logged-out visitors can never see them.

import { requireAdmin } from "@/lib/auth";
import DashboardShell from "@/components/layout/DashboardShell";

const ADMIN_NAV = [
  { href: "/admin", label: "Dashboard", icon: "dashboard" },
  { href: "/admin/flats", label: "Flats", icon: "flats" },
  { href: "/admin/residents", label: "Residents", icon: "residents" },
  { href: "/admin/maintenance", label: "Maintenance", icon: "maintenance" },
  { href: "/admin/notices", label: "Notices", icon: "notices" },
  { href: "/admin/bills", label: "Bills", icon: "bills" },
  { href: "/admin/payments", label: "Payments", icon: "payments" },
  { href: "/admin/reports", label: "Due Reports", icon: "reports" },
];

export default async function AdminLayout({ children }) {
  const user = await requireAdmin();
  return (
    <DashboardShell navItems={ADMIN_NAV} user={user} roleLabel="Admin panel">
      {children}
    </DashboardShell>
  );
}
