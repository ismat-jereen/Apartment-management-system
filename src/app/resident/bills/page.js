// src/app/resident/bills/page.js
// The resident's bills (rent, service charge, utilities), paid/unpaid status,
// and payment history with receipts.

import Link from "next/link";
import { Search } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireResident, getResidentFlat } from "@/lib/auth";
import { formatMoney, formatDate, formatDateTime, monthName, label, MONTHS } from "@/lib/format";
import PageHeader from "@/components/ui/PageHeader";
import FlashMessage from "@/components/ui/FlashMessage";
import StatusBadge from "@/components/ui/StatusBadge";

export const metadata = { title: "Bills & Payments" };

export default async function ResidentBillsPage({ searchParams }) {
  const user = await requireResident();
  const params = await searchParams;
  const flat = await getResidentFlat(user.id);

  if (!flat) {
    return (
      <>
        <PageHeader title="Bills & payments" />
        <div className="card empty">You will see your bills here after the admin assigns you to a flat.</div>
      </>
    );
  }

  const month = params.month ?? "";
  const year = params.year ?? "";
  const status = ["PAID", "UNPAID"].includes(params.status) ? params.status : "";

  // Always limited to this resident's own flat.
  const where = { flatId: flat.id };
  if (month) where.month = Number(month);
  if (year) where.year = Number(year);
  if (status) where.status = status;

  const [bills, payments] = await Promise.all([
    prisma.bill.findMany({
      where,
      orderBy: [{ year: "desc" }, { month: "desc" }, { type: "asc" }],
      include: { payment: { select: { id: true, receiptNo: true } } },
    }),
    prisma.payment.findMany({
      where: { bill: { flatId: flat.id } },
      orderBy: { paidAt: "desc" },
      include: { bill: true },
    }),
  ]);

  const sumBy = (type, st) =>
    bills.filter((b) => b.type === type && (!st || b.status === st)).reduce((s, b) => s + Number(b.amount), 0);
  const unpaidTotal = bills.filter((b) => b.status === "UNPAID").reduce((s, b) => s + Number(b.amount), 0);

  return (
    <>
      <PageHeader title="Bills & payments" subtitle={`Flat ${flat.flatNumber}`}>
        <span className="simulated-tag">Payments are simulated</span>
      </PageHeader>
      <FlashMessage searchParams={params} />

      <div className="grid grid-4">
        <div className="card">
          <div className="stat-label">Monthly rent</div>
          <div className="stat-value">{formatMoney(sumBy("RENT"))}</div>
          <div className="small muted">Unpaid: {formatMoney(sumBy("RENT", "UNPAID"))}</div>
        </div>
        <div className="card">
          <div className="stat-label">Service charges</div>
          <div className="stat-value">{formatMoney(sumBy("SERVICE_CHARGE"))}</div>
          <div className="small muted">Unpaid: {formatMoney(sumBy("SERVICE_CHARGE", "UNPAID"))}</div>
        </div>
        <div className="card">
          <div className="stat-label">Utility bills</div>
          <div className="stat-value">{formatMoney(sumBy("UTILITY"))}</div>
          <div className="small muted">Unpaid: {formatMoney(sumBy("UTILITY", "UNPAID"))}</div>
        </div>
        <div className="card">
          <div className="stat-label">Total unpaid (shown bills)</div>
          <div className="stat-value" style={{ color: unpaidTotal > 0 ? "var(--danger)" : "var(--success)" }}>{formatMoney(unpaidTotal)}</div>
          <div className="small muted">{bills.length} bill(s) listed</div>
        </div>
      </div>

      <div className="card mt">
        <div className="card-header"><h2>My bills</h2></div>
        <form className="filters">
          <select name="month" className="select" defaultValue={month}>
            <option value="">All months</option>
            {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
          </select>
          <input name="year" type="number" className="input" placeholder="Year" defaultValue={year} style={{ width: 110, minWidth: 0 }} />
          <select name="status" className="select" defaultValue={status}>
            <option value="">Paid and unpaid</option>
            <option value="UNPAID">Unpaid</option>
            <option value="PAID">Paid</option>
          </select>
          <button className="btn btn-secondary" type="submit"><Search size={16} /> Filter</button>
          <Link href="/resident/bills" className="btn btn-secondary">Clear</Link>
        </form>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Period</th><th>Type</th><th>Bill</th><th>Amount</th><th>Due date</th><th>Status</th><th></th></tr>
            </thead>
            <tbody>
              {bills.length === 0 && <tr><td colSpan={7} className="empty">No bills found.</td></tr>}
              {bills.map((b) => (
                <tr key={b.id}>
                  <td className="nowrap">{monthName(b.month)} {b.year}</td>
                  <td>{label(b.type)}</td>
                  <td>{b.title}</td>
                  <td className="nowrap bold">{formatMoney(b.amount)}</td>
                  <td className="nowrap">{formatDate(b.dueDate)}</td>
                  <td><StatusBadge value={b.status} /></td>
                  <td>
                    {b.status === "UNPAID" ? (
                      <Link href={`/resident/bills/${b.id}/pay`} className="btn btn-primary btn-sm">Pay now</Link>
                    ) : (
                      <Link href={`/resident/receipts/${b.payment.id}`} className="btn btn-secondary btn-sm">Receipt</Link>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card mt">
        <div className="card-header"><h2>Payment history</h2></div>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Receipt no.</th><th>Bill</th><th>Period</th><th>Amount</th><th>Method</th><th>Paid on</th><th></th></tr>
            </thead>
            <tbody>
              {payments.length === 0 && <tr><td colSpan={7} className="empty">No payments yet.</td></tr>}
              {payments.map((p) => (
                <tr key={p.id}>
                  <td className="bold">{p.receiptNo}</td>
                  <td>{p.bill.title}</td>
                  <td className="nowrap">{monthName(p.bill.month)} {p.bill.year}</td>
                  <td className="nowrap">{formatMoney(p.amount)}</td>
                  <td>{label(p.method)}</td>
                  <td className="nowrap">{formatDateTime(p.paidAt)}</td>
                  <td><Link href={`/resident/receipts/${p.id}`} className="btn btn-secondary btn-sm">View / Print</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
