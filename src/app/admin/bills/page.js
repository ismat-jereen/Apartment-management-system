// src/app/admin/bills/page.js
// Create bills, filter them, record (simulated) payments and change payment status.

import Link from "next/link";
import { Search } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { recordPayment, markBillUnpaid, deleteBill } from "@/actions/bills";
import { formatMoney, formatDate, monthName, label, currentPeriod, MONTHS } from "@/lib/format";
import PageHeader from "@/components/ui/PageHeader";
import FlashMessage from "@/components/ui/FlashMessage";
import StatusBadge from "@/components/ui/StatusBadge";
import ConfirmButton from "@/components/ui/ConfirmButton";
import GenerateBillsForm from "@/components/forms/GenerateBillsForm";

export const metadata = { title: "Bills" };

export default async function AdminBillsPage({ searchParams }) {
  await requireAdmin();
  const params = await searchParams;
  const { month: thisMonth, year: thisYear } = currentPeriod();

  // Filters come from the URL, e.g. /admin/bills?month=12&year=2026&status=UNPAID
  const month = params.month === undefined ? String(thisMonth) : params.month;
  const year = params.year === undefined ? String(thisYear) : params.year;
  const type = ["RENT", "SERVICE_CHARGE", "UTILITY"].includes(params.type) ? params.type : "";
  const status = ["PAID", "UNPAID"].includes(params.status) ? params.status : "";
  const flatId = params.flatId ?? "";

  const where = {};
  if (month) where.month = Number(month);
  if (year) where.year = Number(year);
  if (type) where.type = type;
  if (status) where.status = status;
  if (flatId) where.flatId = Number(flatId);

  const [bills, flats] = await Promise.all([
    prisma.bill.findMany({
      where,
      orderBy: [{ year: "desc" }, { month: "desc" }, { flat: { flatNumber: "asc" } }, { type: "asc" }],
      include: { flat: { select: { flatNumber: true } }, payment: true },
    }),
    prisma.flat.findMany({ orderBy: { flatNumber: "asc" }, select: { id: true, flatNumber: true } }),
  ]);

  const total = bills.reduce((s, b) => s + Number(b.amount), 0);
  const paid = bills.filter((b) => b.status === "PAID").reduce((s, b) => s + Number(b.amount), 0);

  const qs = new URLSearchParams({ month, year, type, status, flatId }).toString();
  const returnTo = `/admin/bills?${qs}`;

  return (
    <>
      <PageHeader title="Bills" subtitle="Create monthly rent, service charge and utility bills, and record payments." />
      <FlashMessage searchParams={params} />

      <div className="card">
        <div className="card-header"><h2>Create bills</h2></div>
        <GenerateBillsForm flats={flats} defaultMonth={thisMonth} defaultYear={thisYear} />
      </div>

      <div className="card">
        <div className="card-header">
          <h2>Bill records</h2>
          <span className="simulated-tag">Payments are simulated</span>
        </div>

        <form className="filters">
          <select name="month" className="select" defaultValue={month}>
            <option value="">All months</option>
            {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
          </select>
          <input name="year" type="number" className="input" placeholder="Year" defaultValue={year} style={{ width: 110, minWidth: 0 }} />
          <select name="type" className="select" defaultValue={type}>
            <option value="">All types</option>
            <option value="RENT">Rent</option>
            <option value="SERVICE_CHARGE">Service charge</option>
            <option value="UTILITY">Utility</option>
          </select>
          <select name="status" className="select" defaultValue={status}>
            <option value="">Paid and unpaid</option>
            <option value="UNPAID">Unpaid</option>
            <option value="PAID">Paid</option>
          </select>
          <select name="flatId" className="select" defaultValue={flatId}>
            <option value="">All flats</option>
            {flats.map((f) => <option key={f.id} value={f.id}>Flat {f.flatNumber}</option>)}
          </select>
          <button className="btn btn-secondary" type="submit"><Search size={16} /> Filter</button>
          <Link href="/admin/bills?month=&year=" className="btn btn-secondary">Show all</Link>
        </form>

        <p className="small muted" style={{ marginBottom: 12 }}>
          {bills.length} bill(s) · Total {formatMoney(total)} · Paid {formatMoney(paid)} · Unpaid <strong style={{ color: "var(--danger)" }}>{formatMoney(total - paid)}</strong>
        </p>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Flat</th><th>Period</th><th>Type</th><th>Bill</th><th>Amount</th><th>Due</th><th>Status</th><th>Payment</th></tr>
            </thead>
            <tbody>
              {bills.length === 0 && <tr><td colSpan={8} className="empty">No bills match these filters.</td></tr>}
              {bills.map((b) => (
                <tr key={b.id}>
                  <td className="bold">{b.flat.flatNumber}</td>
                  <td className="nowrap">{monthName(b.month).slice(0, 3)} {b.year}</td>
                  <td>{label(b.type)}</td>
                  <td>{b.title}</td>
                  <td className="nowrap">{formatMoney(b.amount)}</td>
                  <td className="nowrap">{formatDate(b.dueDate)}</td>
                  <td><StatusBadge value={b.status} /></td>
                  <td>
                    {b.status === "UNPAID" ? (
                      <div className="actions">
                        <form action={recordPayment}>
                          <input type="hidden" name="billId" value={b.id} />
                          <input type="hidden" name="returnTo" value={returnTo} />
                          <select name="method" className="select" style={{ width: "auto", padding: "5px 8px", fontSize: 13 }} defaultValue="CASH">
                            <option value="CASH">Cash</option>
                            <option value="BANK_TRANSFER">Bank</option>
                            <option value="MOBILE_BANKING">Mobile</option>
                          </select>
                          <button className="btn btn-success btn-sm" type="submit">Record payment</button>
                        </form>
                        <form action={deleteBill}>
                          <input type="hidden" name="billId" value={b.id} />
                          <input type="hidden" name="returnTo" value={returnTo} />
                          <ConfirmButton message="Delete this unpaid bill?">Delete</ConfirmButton>
                        </form>
                      </div>
                    ) : (
                      <div className="actions">
                        <Link href={`/admin/payments/${b.payment.id}`} className="small">{b.payment.receiptNo}</Link>
                        <form action={markBillUnpaid}>
                          <input type="hidden" name="billId" value={b.id} />
                          <input type="hidden" name="returnTo" value={returnTo} />
                          <ConfirmButton className="btn btn-secondary btn-sm" message="Mark this bill as unpaid? Its payment record will be removed.">Mark unpaid</ConfirmButton>
                        </form>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
