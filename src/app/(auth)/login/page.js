// src/app/(auth)/login/page.js
// The login page (URL: /login). Shared by admins and residents.

import Link from "next/link";
import LoginForm from "@/components/forms/LoginForm";
import styles from "../auth.module.css";

export const metadata = { title: "Log in | Apartment Management System" };

export default async function LoginPage({ searchParams }) {
  const params = await searchParams;

  return (
    <>
      <h2>Welcome back</h2>
      <p className={styles.subtitle}>Log in to your admin or resident account.</p>

      {params.registered && (
        <div className="alert alert-success">
          Registration submitted! You can log in after the admin approves your account.
        </div>
      )}

      <LoginForm />

      <p className={styles.footer}>
        New resident? <Link href="/register">Create an account</Link>
      </p>

    </>
  );
}
