// src/app/resident/bills/[id]/pay/page.js
// Simulated payment page: shows the bill and a "Confirm payment" button.
// No real payment gateway is used.

import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireResident, getResidentFlat } from "@/lib/auth";
import { residentPayBill } from "@/actions/bills";
import { formatMoney, formatDate, monthName, label } from "@/lib/format";
import PageHeader from "@/components/ui/PageHeader";
import SubmitButton from "@/components/ui/SubmitButton";

export const metadata = { title: "Pay bill" };

export default async function PayBillPage({ params }) {
  const user = await requireResident();
  const { id } = await params;
  const flat = await getResidentFlat(user.id);

  const bill = await prisma.bill.findUnique({ where: { id: Number(id) } });

  // A resident may only open bills of their own flat.
  if (!bill || !flat || bill.flatId !== flat.id) notFound();

  return (
    <>
      <PageHeader title="Pay bill" subtitle={`Flat ${flat.flatNumber}`} />

      <div className="card" style={{ maxWidth: 620 }}>
        <div className="alert alert-warning">
          <strong>Simulated payment.</strong> This is an academic project. No real money is charged and no card details are needed.
        </div>

        <dl className="details">
          <dt>Bill</dt><dd>{bill.title} ({label(bill.type)})</dd>
          <dt>Period</dt><dd>{monthName(bill.month)} {bill.year}</dd>
          <dt>Due date</dt><dd>{formatDate(bill.dueDate)}</dd>
          <dt>Amount</dt><dd style={{ fontSize: 20, fontWeight: 700 }}>{formatMoney(bill.amount)}</dd>
        </dl>

        {bill.status === "PAID" ? (
          <div className="alert alert-success mt">This bill is already paid.</div>
        ) : (
          <form action={residentPayBill} className="form mt">
            <input type="hidden" name="billId" value={bill.id} />
            <div className="field">
              <label htmlFor="method">Payment method (simulated)</label>
              <select id="method" name="method" className="select" defaultValue="MOBILE_BANKING">
                <option value="MOBILE_BANKING">Mobile banking</option>
                <option value="BANK_TRANSFER">Bank transfer</option>
                <option value="CASH">Cash at office</option>
              </select>
            </div>
            <div className="actions">
              <SubmitButton className="btn btn-success" pendingText="Processing...">Confirm payment of {formatMoney(bill.amount)}</SubmitButton>
              <Link href="/resident/bills" className="btn btn-secondary">Cancel</Link>
            </div>
          </form>
        )}
      </div>
    </>
  );
}
