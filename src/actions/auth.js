// src/actions/auth.js
// Server Actions for registration, login and logout.
// "use server" means these functions run only on the server, even though
// forms in the browser call them.

"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { createSession, deleteSession } from "@/lib/auth";
import { text, isEmail, isPhone, oneOf } from "@/lib/validation";

export async function registerResident(prevState, formData) {
  const values = {
    fullName: text(formData, "fullName"),
    email: text(formData, "email").toLowerCase(),
    phone: text(formData, "phone"),
    flatNumber: text(formData, "flatNumber"),
    residentType: text(formData, "residentType"),
  };
  const password = text(formData, "password");
  const confirmPassword = text(formData, "confirmPassword");

  const errors = {};
  if (values.fullName.length < 3) errors.fullName = "Enter your full name (at least 3 letters).";
  if (!isEmail(values.email)) errors.email = "Enter a valid email address.";
  if (!isPhone(values.phone)) errors.phone = "Enter a valid phone number, e.g. 01712345678.";
  if (!values.flatNumber) errors.flatNumber = "Select your flat.";
  if (!oneOf(values.residentType, ["OWNER", "TENANT"])) errors.residentType = "Choose Owner or Tenant.";
  if (password.length < 6) errors.password = "Password must be at least 6 characters.";
  if (password !== confirmPassword) errors.confirmPassword = "Passwords do not match.";

  if (!errors.email) {
    const existing = await prisma.user.findUnique({ where: { email: values.email } });
    if (existing) errors.email = "An account with this email already exists.";
  }

  if (!errors.flatNumber) {
    const flat = await prisma.flat.findUnique({ where: { flatNumber: values.flatNumber } });
    if (!flat) errors.flatNumber = "This flat does not exist.";
  }

  if (Object.keys(errors).length > 0) {
    return { errors, values };
  }

  await prisma.user.create({
    data: {
      fullName: values.fullName,
      email: values.email,
      phone: values.phone,
      passwordHash: await bcrypt.hash(password, 10),
      role: "RESIDENT",
      residentType: values.residentType,
      status: "PENDING",
      requestedFlatNo: values.flatNumber,
    },
  });

  redirect("/login?registered=1");
}

export async function login(prevState, formData) {
  const email = text(formData, "email").toLowerCase();
  const password = text(formData, "password");

  if (!email || !password) {
    return { error: "Please enter your email and password.", email };
  }

  const user = await prisma.user.findUnique({ where: { email } });

  // Same message for "no such user" and "wrong password", so attackers
  // cannot find out which emails are registered.
  const passwordOk = user ? await bcrypt.compare(password, user.passwordHash) : false;
  if (!user || !passwordOk) {
    return { error: "Incorrect email or password.", email };
  }

  if (user.role === "RESIDENT" && user.status === "PENDING") {
    return {
      error: "Your registration is waiting for admin approval. You can log in once it is approved.",
      type: "warning",
      email,
    };
  }

  if (user.role === "RESIDENT" && user.status === "REJECTED") {
    return {
      error: "Your registration was rejected by the admin. Please contact the building office.",
      email,
    };
  }

  await createSession(user.id);
  redirect(user.role === "ADMIN" ? "/admin" : "/resident");
}

export async function logout() {
  await deleteSession();
  redirect("/login");
}
