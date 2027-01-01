// src/app/(auth)/register/page.js
// Resident registration page (URL: /register).
// This is a Server Component, so it can load the list of flats from MySQL
// and pass it to the form.

import Link from "next/link";
import { prisma } from "@/lib/prisma";
import RegisterForm from "@/components/forms/RegisterForm";
import styles from "../auth.module.css";

export const metadata = { title: "Register | Apartment Management System" };

export default async function RegisterPage() {
  const flats = await prisma.flat.findMany({
    select: { flatNumber: true, floor: true },
    orderBy: { flatNumber: "asc" },
  });

  return (
    <>
      <h2>Resident registration</h2>
      <p className={styles.subtitle}>Create your account. The admin will review and approve it.</p>

      <RegisterForm flats={flats} />

      <p className={styles.footer}>
        Already registered? <Link href="/login">Log in</Link>
      </p>
    </>
  );
}
