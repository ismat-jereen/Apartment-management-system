// src/lib/auth.js
// Login sessions: create, read and delete them, plus page guards
// (requireAdmin / requireResident) that protect private pages.

import crypto from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";

const SESSION_COOKIE = "ams_session";
const SESSION_DAYS = 7;

// We never store the raw cookie token in the database, only its SHA-256 hash.
// If someone stole the Session table, they still could not log in.
function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

// Called after a successful login.
export async function createSession(userId) {
  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);

  await prisma.session.create({
    data: { token: hashToken(token), userId, expiresAt },
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true, // browser JavaScript cannot read it
    secure: process.env.NODE_ENV === "production", // HTTPS only in production
    sameSite: "lax", // not sent with requests from other websites
    path: "/",
    expires: expiresAt,
  });
}

// Called on logout.
export async function deleteSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (token) {
    await prisma.session.deleteMany({ where: { token: hashToken(token) } });
  }
  cookieStore.delete(SESSION_COOKIE);
}

// Returns the logged-in user, or null.
export async function getCurrentUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const session = await prisma.session.findUnique({
    where: { token: hashToken(token) },
    include: { user: true },
  });

  if (!session) return null;

  if (session.expiresAt < new Date()) {
    await prisma.session.delete({ where: { id: session.id } });
    return null;
  }

  const user = session.user;

  // A resident who was approved and later rejected loses access immediately.
  if (user.role === "RESIDENT" && user.status !== "APPROVED") return null;

  // Never pass the password hash around the app.
  const { passwordHash, ...safeUser } = user;
  void passwordHash;
  return safeUser;
}

// Use at the top of every admin page and admin action.
export async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "ADMIN") redirect("/resident");
  return user;
}

// Use at the top of every resident page and resident action.
export async function requireResident() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "RESIDENT") redirect("/admin");
  return user;
}

// The flat a resident belongs to (as owner or as tenant), or null.
export async function getResidentFlat(userId) {
  return prisma.flat.findFirst({
    where: { OR: [{ ownerId: userId }, { tenantId: userId }] },
    include: {
      owner: { select: { fullName: true, phone: true, email: true } },
      tenant: { select: { fullName: true, phone: true, email: true } },
    },
  });
}
