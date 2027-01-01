// src/actions/flats.js
// Admin: add, edit and delete flats.

"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { text, toInt, toMoney } from "@/lib/validation";

// Reads and checks the flat form. Used by both create and update.
async function readFlatForm(formData, flatId = null) {
  const values = {
    flatNumber: text(formData, "flatNumber").toUpperCase(),
    floor: text(formData, "floor"),
    sizeSqft: text(formData, "sizeSqft"),
    monthlyRent: text(formData, "monthlyRent"),
    ownerId: text(formData, "ownerId"),
    tenantId: text(formData, "tenantId"),
  };

  const errors = {};
  const floor = toInt(values.floor);
  const sizeSqft = toInt(values.sizeSqft);
  const monthlyRent = toMoney(values.monthlyRent);
  const ownerId = values.ownerId ? toInt(values.ownerId) : null;
  const tenantId = values.tenantId ? toInt(values.tenantId) : null;

  if (!/^[A-Z0-9-]{1,20}$/.test(values.flatNumber)) errors.flatNumber = "Use letters, numbers and dashes only, e.g. A-1.";
  if (floor === null || floor < 0 || floor > 200) errors.floor = "Enter a valid floor number.";
  if (sizeSqft === null || sizeSqft < 100 || sizeSqft > 100000) errors.sizeSqft = "Enter the size in square feet (100 or more).";
  if (monthlyRent === null) errors.monthlyRent = "Enter a valid rent amount.";
  if (ownerId && tenantId && ownerId === tenantId) errors.tenantId = "Owner and tenant must be different people.";

  if (!errors.flatNumber) {
    const duplicate = await prisma.flat.findUnique({ where: { flatNumber: values.flatNumber } });
    if (duplicate && duplicate.id !== flatId) errors.flatNumber = "Another flat already uses this number.";
  }

  // A person can own one flat and rent one flat at most (unique columns).
  if (ownerId) {
    const other = await prisma.flat.findFirst({ where: { ownerId, NOT: flatId ? { id: flatId } : undefined } });
    if (other) errors.ownerId = `This person is already the owner of flat ${other.flatNumber}.`;
  }
  if (tenantId) {
    const other = await prisma.flat.findFirst({ where: { tenantId, NOT: flatId ? { id: flatId } : undefined } });
    if (other) errors.tenantId = `This person is already the tenant of flat ${other.flatNumber}.`;
  }

  return {
    values,
    errors,
    data: { flatNumber: values.flatNumber, floor, sizeSqft, monthlyRent, ownerId, tenantId },
  };
}

export async function createFlat(prevState, formData) {
  await requireAdmin();
  const { values, errors, data } = await readFlatForm(formData);
  if (Object.keys(errors).length > 0) return { errors, values };

  await prisma.flat.create({ data });
  revalidatePath("/admin/flats");
  redirect("/admin/flats?success=" + encodeURIComponent(`Flat ${data.flatNumber} was added.`));
}

export async function updateFlat(prevState, formData) {
  await requireAdmin();
  const id = toInt(text(formData, "id"));
  const { values, errors, data } = await readFlatForm(formData, id);
  if (Object.keys(errors).length > 0) return { errors, values };

  await prisma.flat.update({ where: { id }, data });
  revalidatePath("/admin/flats");
  redirect("/admin/flats?success=" + encodeURIComponent(`Flat ${data.flatNumber} was updated.`));
}

export async function deleteFlat(formData) {
  await requireAdmin();
  const id = toInt(text(formData, "id"));

  const billCount = await prisma.bill.count({ where: { flatId: id } });
  if (billCount > 0) {
    redirect("/admin/flats?error=" + encodeURIComponent(
      `This flat has ${billCount} bill(s) in its payment history, so it cannot be deleted.`
    ));
  }

  await prisma.flat.delete({ where: { id } });
  revalidatePath("/admin/flats");
  redirect("/admin/flats?success=" + encodeURIComponent("Flat deleted."));
}
