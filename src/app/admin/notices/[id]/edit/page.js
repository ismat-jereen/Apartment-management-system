// src/app/admin/notices/[id]/edit/page.js
// "Edit notice" page.

import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { updateNotice } from "@/actions/notices";
import PageHeader from "@/components/ui/PageHeader";
import NoticeForm from "@/components/forms/NoticeForm";

export const metadata = { title: "Edit notice" };

export default async function EditNoticePage({ params }) {
  await requireAdmin();
  const { id } = await params;
  const notice = await prisma.notice.findUnique({ where: { id: Number(id) } });
  if (!notice) notFound();

  return (
    <>
      <PageHeader title="Edit notice" />
      <NoticeForm action={updateNotice} notice={notice} />
    </>
  );
}
