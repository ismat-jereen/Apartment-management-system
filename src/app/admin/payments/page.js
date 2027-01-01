// src/app/admin/payments/page.js
// Payment history: every recorded (simulated) payment, with search and filters.

import Link from "next/link";
import { Search } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { formatMoney, formatDateTime, monthName, label, MONTHS } from "@/lib/format";
import PageHeader from "@/components/ui/PageHeader";

export const metadata = { title: "Payments" };

export default async function AdminPaymentsPage({ searchParams }) {
  await requireAdmin();
  const params = await searchParams;
  const q = (params.q ?? "").trim();
  const month = params.month ?? "";
  const year = params.year ?? "";
  const method = ["CASH", "BANK_TRANSFER", "MOBILE_BANKING"].includes(params.method) ? params.method : "";

  // Build the filter step by step. All conditions must match (AND).
  const conditions = [];
  if (month) conditions.push({ bill: { month: Number(month) } });
  if (year) conditions.push({ bill: { year: Number(year) } });
  if (method) conditions.push({ method });
  if (q) {
    conditions.push({
      OR: [
        { receiptNo: { contains: q } },
        { bill: { title: { contains: q } } },
        { bill: { flat: { flatNumber: { contains: q } } } },
      ],
    });
  }
  const where = { AND: conditions };

  const payments = await prisma.payment.findMany({
    where,
    orderBy: { paidAt: "desc" },
    include: {
      bill: { include: { flat: { select: { flatNumber: true } } } },
      recordedBy: { select: { fullName: true, role: true } },
    },
  });

  const total = payments.reduce((s, p) => s + Number(p.amount), 0);

  return (
    <>
      <PageHeader title="Payment history" subtitle="All payments recorded in the system.">
        <span className="simulated-tag">Simulated payments</span>
      </PageHeader>

      <div className="card">
        <form className="filters">
          <input name="q" className="input grow" placeholder="Search receipt no., flat or bill" defaultValue={q} />
          <select name="month" className="select" defaultValue={month}>
            <option value="">All months</option>
            {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
          </select>
          <input name="year" type="number" className="input" placeholder="Year" defaultValue={year} style={{ width: 110, minWidth: 0 }} />
          <select name="method" className="select" defaultValue={method}>
            <option value="">All methods</option>
            <option value="CASH">Cash</option>
            <option value="BANK_TRANSFER">Bank transfer</option>
            <option value="MOBILE_BANKING">Mobile banking</option>
          </select>
          <button className="btn btn-secondary" type="submit"><Search size={16} /> Filter</button>
          <Link href="/admin/payments" className="btn btn-secondary">Clear</Link>
        </form>

        <p className="small muted" style={{ marginBottom: 12 }}>{payments.length} payment(s) · Total {formatMoney(total)}</p>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Receipt</th><th>Flat</th><th>Bill</th><th>Period</th><th>Amount</th><th>Method</th><th>Paid on</th><th>Recorded by</th></tr>
            </thead>
            <tbody>
              {payments.length === 0 && <tr><td colSpan={8} className="empty">No payments found.</td></tr>}
              {payments.map((p) => (
                <tr key={p.id}>
                  <td><Link href={`/admin/payments/${p.id}`} className="bold">{p.receiptNo}</Link></td>
                  <td>{p.bill.flat.flatNumber}</td>
                  <td>{p.bill.title}</td>
                  <td className="nowrap">{monthName(p.bill.month).slice(0, 3)} {p.bill.year}</td>
                  <td className="nowrap">{formatMoney(p.amount)}</td>
                  <td>{label(p.method)}</td>
                  <td className="nowrap">{formatDateTime(p.paidAt)}</td>
                  <td>{p.recordedBy ? `${p.recordedBy.fullName} (${label(p.recordedBy.role)})` : "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
