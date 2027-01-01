// src/actions/maintenance.js
// Residents submit requests; the admin updates their status.

"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireAdmin, requireResident, getResidentFlat } from "@/lib/auth";
import { text, toInt, oneOf } from "@/lib/validation";

export async function submitMaintenanceRequest(prevState, formData) {
  const user = await requireResident();

  const values = {
    category: text(formData, "category"),
    title: text(formData, "title"),
    description: text(formData, "description"),
  };

  const errors = {};
  if (!oneOf(values.category, ["WATER", "ELECTRICITY", "LIFT", "OTHER"])) errors.category = "Choose a category.";
  if (values.title.length < 5 || values.title.length > 150) errors.title = "Write a short title (5 to 150 characters).";
  if (values.description.length < 10) errors.description = "Describe the problem (at least 10 characters).";
  if (Object.keys(errors).length > 0) return { errors, values };

  const flat = await getResidentFlat(user.id);

  await prisma.maintenanceRequest.create({
    data: {
      residentId: user.id, // always from the session, never from the form
      flatId: flat?.id ?? null,
      category: values.category,
      title: values.title,
      description: values.description,
    },
  });

  revalidatePath("/resident", "layout");
  revalidatePath("/admin", "layout");
  return { success: "Your request was submitted. You can track its status below.", values: {} };
}

export async function updateMaintenanceStatus(formData) {
  await requireAdmin();
  const id = toInt(text(formData, "id"));
  const status = oneOf(text(formData, "status"), ["PENDING", "IN_PROGRESS", "SOLVED"]);
  const adminNote = text(formData, "adminNote");

  if (!id || !status) redirect("/admin/maintenance?error=" + encodeURIComponent("Invalid status."));

  await prisma.maintenanceRequest.update({
    where: { id },
    data: { status, adminNote: adminNote || null },
  });

  revalidatePath("/admin", "layout");
  revalidatePath("/resident", "layout");
  redirect(`/admin/maintenance/${id}?success=` + encodeURIComponent("Request updated."));
}
