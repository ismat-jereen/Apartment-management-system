// src/actions/residents.js
// Admin: approve, reject, assign to a flat, and remove residents.

"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { text, toInt } from "@/lib/validation";

// Puts a resident into a flat as owner or tenant, based on their residentType.
// First removes them from any flat they were linked to before.
async function assignToFlat(user, flatId) {
  const column = user.residentType === "OWNER" ? "ownerId" : "tenantId";

  await prisma.$transaction([
    prisma.flat.updateMany({ where: { ownerId: user.id }, data: { ownerId: null } }),
    prisma.flat.updateMany({ where: { tenantId: user.id }, data: { tenantId: null } }),
    prisma.flat.update({ where: { id: flatId }, data: { [column]: user.id } }),
  ]);
}

function back(formData, message, isError = false) {
  const returnTo = text(formData, "returnTo") || "/admin/residents";
  const sep = returnTo.includes("?") ? "&" : "?";
  redirect(`${returnTo}${sep}${isError ? "error" : "success"}=${encodeURIComponent(message)}`);
}

export async function approveResident(formData) {
  await requireAdmin();
  const id = toInt(text(formData, "id"));
  const user = await prisma.user.update({ where: { id }, data: { status: "APPROVED" } });

  // Automatically place them in the flat they chose, if that place is free.
  let note = "";
  if (user.requestedFlatNo) {
    const flat = await prisma.flat.findUnique({ where: { flatNumber: user.requestedFlatNo } });
    const alreadyAssigned = await prisma.flat.findFirst({
      where: { OR: [{ ownerId: user.id }, { tenantId: user.id }] },
    });
    const column = user.residentType === "OWNER" ? "ownerId" : "tenantId";
    if (flat && !alreadyAssigned && flat[column] === null) {
      await assignToFlat(user, flat.id);
      note = ` and assigned to flat ${flat.flatNumber}`;
    } else if (!alreadyAssigned) {
      note = ". Please assign a flat manually";
    }
  }

  revalidatePath("/admin", "layout");
  back(formData, `${user.fullName} was approved${note}.`);
}

export async function rejectResident(formData) {
  await requireAdmin();
  const id = toInt(text(formData, "id"));
  const user = await prisma.user.update({ where: { id }, data: { status: "REJECTED" } });

  // A rejected resident is removed from any flat and logged out everywhere.
  await prisma.$transaction([
    prisma.flat.updateMany({ where: { ownerId: id }, data: { ownerId: null } }),
    prisma.flat.updateMany({ where: { tenantId: id }, data: { tenantId: null } }),
    prisma.session.deleteMany({ where: { userId: id } }),
  ]);

  revalidatePath("/admin", "layout");
  back(formData, `${user.fullName} was rejected.`);
}

export async function assignResidentFlat(formData) {
  await requireAdmin();
  const id = toInt(text(formData, "id"));
  const flatId = toInt(text(formData, "flatId"));
  const residentType = text(formData, "residentType");

  if (!flatId) back(formData, "Please choose a flat.", true);
  if (!["OWNER", "TENANT"].includes(residentType)) back(formData, "Please choose Owner or Tenant.", true);

  const user = await prisma.user.update({ where: { id }, data: { residentType } });
  const flat = await prisma.flat.findUnique({ where: { id: flatId } });
  if (!flat) back(formData, "Flat not found.", true);

  const column = residentType === "OWNER" ? "ownerId" : "tenantId";
  if (flat[column] !== null && flat[column] !== user.id) {
    back(formData, `Flat ${flat.flatNumber} already has ${residentType === "OWNER" ? "an owner" : "a tenant"}. Remove them first from Flats > Edit.`, true);
  }

  await assignToFlat(user, flatId);
  revalidatePath("/admin", "layout");
  back(formData, `${user.fullName} is now the ${residentType === "OWNER" ? "owner" : "tenant"} of flat ${flat.flatNumber}.`);
}

export async function unassignResidentFlat(formData) {
  await requireAdmin();
  const id = toInt(text(formData, "id"));
  await prisma.$transaction([
    prisma.flat.updateMany({ where: { ownerId: id }, data: { ownerId: null } }),
    prisma.flat.updateMany({ where: { tenantId: id }, data: { tenantId: null } }),
  ]);
  revalidatePath("/admin", "layout");
  back(formData, "Resident removed from the flat.");
}

export async function deleteResident(formData) {
  await requireAdmin();
  const id = toInt(text(formData, "id"));
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user || user.role !== "RESIDENT") back(formData, "Resident not found.", true);

  // Flats are kept (owner/tenant become empty); requests and sessions are removed.
  await prisma.user.delete({ where: { id } });
  revalidatePath("/admin", "layout");
  redirect("/admin/residents?success=" + encodeURIComponent(`${user.fullName} was deleted.`));
}
