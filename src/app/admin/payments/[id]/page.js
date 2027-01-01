// src/app/admin/payments/[id]/page.js
// Admin view of a printable receipt.

import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import Receipt from "@/components/Receipt";
import PrintButton from "@/components/ui/PrintButton";

export const metadata = { title: "Receipt" };

export default async function AdminReceiptPage({ params }) {
  await requireAdmin();
  const { id } = await params;

  const payment = await prisma.payment.findUnique({
    where: { id: Number(id) },
    include: {
      bill: { include: { flat: { include: { owner: true, tenant: true } } } },
      recordedBy: { select: { fullName: true } },
    },
  });
  if (!payment) notFound();

  return (
    <>
      <div className="actions no-print" style={{ marginBottom: 20 }}>
        <Link href="/admin/payments" className="btn btn-secondary">Back to payments</Link>
        <PrintButton />
      </div>
      <Receipt payment={payment} />
    </>
  );
}
