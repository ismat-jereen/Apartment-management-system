// src/app/admin/flats/[id]/edit/page.js
// "Edit flat" page (URL: /admin/flats/5/edit). [id] is the flat's id from the URL.

import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { updateFlat } from "@/actions/flats";
import PageHeader from "@/components/ui/PageHeader";
import FlatForm from "@/components/forms/FlatForm";

export const metadata = { title: "Edit flat" };

export default async function EditFlatPage({ params }) {
  await requireAdmin();
  const { id } = await params;

  const flat = await prisma.flat.findUnique({ where: { id: Number(id) } });
  if (!flat) notFound();

  const residents = await prisma.user.findMany({
    where: { role: "RESIDENT", status: "APPROVED" },
    select: { id: true, fullName: true, email: true, residentType: true },
    orderBy: { fullName: "asc" },
  });

  // Decimal values cannot be sent to a client component, so we convert to Number.
  const flatData = { ...flat, monthlyRent: Number(flat.monthlyRent) };

  return (
    <>
      <PageHeader title={`Edit flat ${flat.flatNumber}`} subtitle="Change the flat details, owner or tenant." />
      <FlatForm action={updateFlat} flat={flatData} residents={residents} />
    </>
  );
}
