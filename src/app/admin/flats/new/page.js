// src/app/admin/flats/new/page.js
// "Add flat" page (URL: /admin/flats/new).

import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { createFlat } from "@/actions/flats";
import PageHeader from "@/components/ui/PageHeader";
import FlatForm from "@/components/forms/FlatForm";

export const metadata = { title: "Add flat" };

export default async function NewFlatPage() {
  await requireAdmin();
  const residents = await prisma.user.findMany({
    where: { role: "RESIDENT", status: "APPROVED" },
    select: { id: true, fullName: true, email: true, residentType: true },
    orderBy: { fullName: "asc" },
  });

  return (
    <>
      <PageHeader title="Add flat" subtitle="Enter the details of the new flat." />
      <FlatForm action={createFlat} residents={residents} />
    </>
  );
}
