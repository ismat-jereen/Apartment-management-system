// src/components/layout/DashboardShell.js
// The frame around every admin and resident page: sidebar, top bar and content.
// "use client" because it reacts to clicks (opening the mobile menu)
// and needs to know the current URL to highlight the active link.

"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2, LayoutDashboard, Home, Users, Wrench, Megaphone, Receipt,
  CreditCard, FileBarChart, LogOut, Menu, X, UserCircle,
} from "lucide-react";
import { logout } from "@/actions/auth";
import styles from "./DashboardShell.module.css";

// Icons are chosen by name, because server pages cannot pass
// icon components to a client component.
const ICONS = {
  dashboard: LayoutDashboard,
  flats: Building2,
  home: Home,
  residents: Users,
  maintenance: Wrench,
  notices: Megaphone,
  bills: Receipt,
  payments: CreditCard,
  reports: FileBarChart,
};

export default function DashboardShell({ navItems, user, roleLabel, children }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  // "/admin" should only be active on exactly "/admin";
  // other links are active on their own page and sub-pages.
  function isActive(href) {
    if (href === "/admin" || href === "/resident") return pathname === href;
    return pathname === href || pathname.startsWith(href + "/");
  }

  return (
    <div className={styles.shell}>
      <aside className={`${styles.sidebar} ${menuOpen ? styles.open : ""} no-print`}>
        <div className={styles.brand}>
          <span className={styles.brandIcon}>
            <Building2 size={20} />
          </span>
          <div>
            <strong>AMS</strong>
            <span>Apartment Manager</span>
          </div>
          <button className={styles.closeBtn} onClick={() => setMenuOpen(false)} aria-label="Close menu">
            <X size={20} />
          </button>
        </div>

        <p className={styles.navTitle}>{roleLabel}</p>
        <nav className={styles.nav}>
          {navItems.map((item) => {
            const Icon = ICONS[item.icon] ?? LayoutDashboard;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`${styles.navLink} ${isActive(item.href) ? styles.active : ""}`}
                onClick={() => setMenuOpen(false)}
              >
                <Icon size={18} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <form action={logout} className={styles.logoutForm}>
          <button type="submit" className={styles.logoutBtn}>
            <LogOut size={18} />
            Log out
          </button>
        </form>
      </aside>

      {menuOpen && <div className={styles.backdrop} onClick={() => setMenuOpen(false)} />}

      <div className={styles.main}>
        <header className={`${styles.topbar} no-print`}>
          <button className={styles.menuBtn} onClick={() => setMenuOpen(true)} aria-label="Open menu">
            <Menu size={22} />
          </button>
          <div className={styles.topbarTitle}>Apartment Management System</div>
          <div className={styles.user}>
            <UserCircle size={30} strokeWidth={1.5} />
            <div>
              <strong>{user.fullName}</strong>
              <span>{user.email}</span>
            </div>
          </div>
        </header>

        <main className={styles.content}>{children}</main>
      </div>
    </div>
  );
}
