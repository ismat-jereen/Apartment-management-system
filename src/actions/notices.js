// src/actions/notices.js
// Admin: create, edit, publish/hide and delete notices.

"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { text, toInt, oneOf } from "@/lib/validation";

function readNoticeForm(formData) {
  const values = {
    title: text(formData, "title"),
    content: text(formData, "content"),
    category: text(formData, "category"),
    isPublished: formData.get("isPublished") === "on",
  };
  const errors = {};
  if (values.title.length < 3 || values.title.length > 200) errors.title = "Title must be 3 to 200 characters.";
  if (values.content.length < 10) errors.content = "Write the notice (at least 10 characters).";
  if (!oneOf(values.category, ["GENERAL", "MEETING", "RULES", "EVENT"])) errors.category = "Choose a category.";
  return { values, errors };
}

export async function createNotice(prevState, formData) {
  const admin = await requireAdmin();
  const { values, errors } = readNoticeForm(formData);
  if (Object.keys(errors).length > 0) return { errors, values };

  await prisma.notice.create({ data: { ...values, authorId: admin.id } });
  revalidatePath("/admin", "layout");
  revalidatePath("/resident", "layout");
  redirect("/admin/notices?success=" + encodeURIComponent("Notice published."));
}

export async function updateNotice(prevState, formData) {
  await requireAdmin();
  const id = toInt(text(formData, "id"));
  const { values, errors } = readNoticeForm(formData);
  if (Object.keys(errors).length > 0) return { errors, values };

  await prisma.notice.update({ where: { id }, data: values });
  revalidatePath("/admin", "layout");
  revalidatePath("/resident", "layout");
  redirect("/admin/notices?success=" + encodeURIComponent("Notice updated."));
}

export async function toggleNoticePublished(formData) {
  await requireAdmin();
  const id = toInt(text(formData, "id"));
  const notice = await prisma.notice.findUnique({ where: { id } });
  await prisma.notice.update({ where: { id }, data: { isPublished: !notice.isPublished } });
  revalidatePath("/admin", "layout");
  revalidatePath("/resident", "layout");
  redirect("/admin/notices?success=" + encodeURIComponent(notice.isPublished ? "Notice hidden from residents." : "Notice is now visible to residents."));
}

export async function deleteNotice(formData) {
  await requireAdmin();
  const id = toInt(text(formData, "id"));
  await prisma.notice.delete({ where: { id } });
  revalidatePath("/admin", "layout");
  revalidatePath("/resident", "layout");
  redirect("/admin/notices?success=" + encodeURIComponent("Notice deleted."));
}
