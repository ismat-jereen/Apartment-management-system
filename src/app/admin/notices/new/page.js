// src/app/admin/notices/new/page.js
// "New notice" page.

import { requireAdmin } from "@/lib/auth";
import { createNotice } from "@/actions/notices";
import PageHeader from "@/components/ui/PageHeader";
import NoticeForm from "@/components/forms/NoticeForm";

export const metadata = { title: "New notice" };

export default async function NewNoticePage() {
  await requireAdmin();
  return (
    <>
      <PageHeader title="New notice" subtitle="Write a notice for residents: meetings, rules, events and more." />
      <NoticeForm action={createNotice} />
    </>
  );
}
