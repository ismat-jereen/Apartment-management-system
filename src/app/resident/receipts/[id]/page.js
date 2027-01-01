// src/app/resident/receipts/[id]/page.js
// The resident's printable receipt. Residents can only open receipts of their own flat.

import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireResident, getResidentFlat } from "@/lib/auth";
import Receipt from "@/components/Receipt";
import PrintButton from "@/components/ui/PrintButton";

export const metadata = { title: "Receipt" };

export default async function ResidentReceiptPage({ params, searchParams }) {
  const user = await requireResident();
  const { id } = await params;
  const query = await searchParams;
  const flat = await getResidentFlat(user.id);

  const payment = await prisma.payment.findUnique({
    where: { id: Number(id) },
    include: {
      bill: { include: { flat: { include: { owner: true, tenant: true } } } },
      recordedBy: { select: { fullName: true } },
    },
  });

  // Security check: the receipt must belong to this resident's flat.
  if (!payment || !flat || payment.bill.flatId !== flat.id) notFound();

  return (
    <>
      {query.paid && (
        <div className="alert alert-success no-print">Payment successful (simulated). Your receipt is below.</div>
      )}
      <div className="actions no-print" style={{ marginBottom: 20 }}>
        <Link href="/resident/bills" className="btn btn-secondary">Back to bills</Link>
        <PrintButton />
      </div>
      <Receipt payment={payment} />
    </>
  );
}
