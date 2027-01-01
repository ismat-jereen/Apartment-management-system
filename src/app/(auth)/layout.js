// src/app/(auth)/layout.js
// Two-column layout shared by the login and register pages.
// The (auth) folder name is in brackets, so it does NOT appear in the URL.

import { Building2, ShieldCheck, Wrench, Receipt } from "lucide-react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import styles from "./auth.module.css";

export default async function AuthLayout({ children }) {
  // Already logged in? Go straight to the dashboard.
  const user = await getCurrentUser();
  if (user) redirect(user.role === "ADMIN" ? "/admin" : "/resident");

  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <div className={styles.brand}>
          <span className={styles.brandIcon}>
            <Building2 size={22} />
          </span>
          <strong>Apartment Management System</strong>
        </div>
        <h1>Run your building from one simple dashboard.</h1>
        <p>Flats, residents, bills, notices and repairs, all in one place for admins and residents.</p>
        <ul className={styles.features}>
          <li><ShieldCheck size={18} /> Admin approval for every new resident</li>
          <li><Wrench size={18} /> Maintenance requests with live status</li>
          <li><Receipt size={18} /> Monthly bills, payment history and receipts</li>
        </ul>
      </section>
      <section className={styles.formSide}>
        <div className={styles.formBox}>{children}</div>
      </section>
    </div>
  );
}
