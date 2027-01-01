// src/app/admin/reports/page.js
// Monthly due report: pick a month and year, see every flat with unpaid bills
// and the total outstanding amount. Can be printed.

import Link from "next/link";
import { Search } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { formatMoney, formatDate, monthName, label, currentPeriod, MONTHS } from "@/lib/format";
import PageHeader from "@/components/ui/PageHeader";
import StatCard from "@/components/ui/StatCard";
import StatusBadge from "@/components/ui/StatusBadge";
import PrintButton from "@/components/ui/PrintButton";
import { AlertCircle, Building2, Wallet, Receipt } from "lucide-react";

export const metadata = { title: "Monthly due report" };

export default async function ReportsPage({ searchParams }) {
  await requireAdmin();
  const params = await searchParams;
  const now = currentPeriod();
  const month = Number(params.month) || now.month;
  const year = Number(params.year) || now.year;
  const type = ["RENT", "SERVICE_CHARGE", "UTILITY"].includes(params.type) ? params.type : "";
  const status = ["PAID", "UNPAID", "ALL"].includes(params.status) ? params.status : "UNPAID";

  const where = { month, year };
  if (type) where.type = type;
  if (status !== "ALL") where.status = status;

  const [bills, periodTotals] = await Promise.all([
    prisma.bill.findMany({
      where,
      orderBy: [{ flat: { flatNumber: "asc" } }, { type: "asc" }],
      include: {
        flat: { include: { owner: { select: { fullName: true, phone: true } }, tenant: { select: { fullName: true, phone: true } } } },
        payment: { select: { receiptNo: true, paidAt: true } },
      },
    }),
    prisma.bill.groupBy({
      by: ["status"],
      where: { month, year, ...(type ? { type } : {}) },
      _sum: { amount: true },
    }),
  ]);

  // Group bills by flat for the summary table.
  const byFlat = new Map();
  for (const b of bills) {
    if (!byFlat.has(b.flatId)) {
      byFlat.set(b.flatId, { flat: b.flat, RENT: 0, SERVICE_CHARGE: 0, UTILITY: 0, total: 0, count: 0 });
    }
    const row = byFlat.get(b.flatId);
    row[b.type] += Number(b.amount);
    row.total += Number(b.amount);
    row.count += 1;
  }
  const flatRows = [...byFlat.values()];

  const paidSum = Number(periodTotals.find((g) => g.status === "PAID")?._sum.amount ?? 0);
  const unpaidSum = Number(periodTotals.find((g) => g.status === "UNPAID")?._sum.amount ?? 0);
  const shownTotal = flatRows.reduce((s, r) => s + r.total, 0);

  return (
    <>
      <PageHeader title="Monthly due report" subtitle={`${monthName(month)} ${year}${type ? " · " + label(type) : ""}`}>
        <PrintButton label="Print report" className="btn btn-secondary" />
      </PageHeader>

      <div className="card no-print">
        <form className="filters" style={{ marginBottom: 0 }}>
          <div className="field">
            <span className="label">Month</span>
            <select name="month" className="select" defaultValue={month}>
              {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
            </select>
          </div>
          <div className="field">
            <span className="label">Year</span>
            <input name="year" type="number" className="input" defaultValue={year} style={{ width: 110, minWidth: 0 }} />
          </div>
          <div className="field">
            <span className="label">Bill type</span>
            <select name="type" className="select" defaultValue={type}>
              <option value="">All types</option>
              <option value="RENT">Rent</option>
              <option value="SERVICE_CHARGE">Service charge</option>
              <option value="UTILITY">Utility</option>
            </select>
          </div>
          <div className="field">
            <span className="label">Show</span>
            <select name="status" className="select" defaultValue={status}>
              <option value="UNPAID">Unpaid only (dues)</option>
              <option value="PAID">Paid only</option>
              <option value="ALL">All records</option>
            </select>
          </div>
          <button className="btn btn-primary" type="submit"><Search size={16} /> View report</button>
        </form>
      </div>

      <div className="grid grid-4 mt">
        <StatCard icon={<AlertCircle size={22} />} label="Total outstanding" value={formatMoney(unpaidSum)} tone="danger" />
        <StatCard icon={<Wallet size={22} />} label="Collected" value={formatMoney(paidSum)} tone="success" />
        <StatCard icon={<Building2 size={22} />} label={status === "UNPAID" ? "Flats with dues" : "Flats in report"} value={flatRows.length} tone="warning" />
        <StatCard icon={<Receipt size={22} />} label="Bill records" value={bills.length} tone="info" />
      </div>

      <div className="card mt">
        <div className="card-header">
          <h2>{status === "UNPAID" ? "Flats with unpaid bills" : "Summary by flat"}</h2>
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Flat</th><th>Resident</th><th>Phone</th><th>Rent</th><th>Service charge</th><th>Utilities</th><th>Total</th></tr>
            </thead>
            <tbody>
              {flatRows.length === 0 && (
                <tr><td colSpan={7} className="empty">{status === "UNPAID" ? "No dues for this month. Every bill is paid." : "No records."}</td></tr>
              )}
              {flatRows.map((r) => {
                const person = r.flat.tenant ?? r.flat.owner;
                return (
                  <tr key={r.flat.id}>
                    <td className="bold"><Link href={`/admin/flats/${r.flat.id}`}>{r.flat.flatNumber}</Link></td>
                    <td>{person?.fullName ?? <span className="muted">-</span>}</td>
                    <td>{person?.phone ?? "-"}</td>
                    <td className="nowrap">{formatMoney(r.RENT)}</td>
                    <td className="nowrap">{formatMoney(r.SERVICE_CHARGE)}</td>
                    <td className="nowrap">{formatMoney(r.UTILITY)}</td>
                    <td className="nowrap bold">{formatMoney(r.total)}</td>
                  </tr>
                );
              })}
            </tbody>
            {flatRows.length > 0 && (
              <tfoot>
                <tr>
                  <td colSpan={6} className="bold">Grand total</td>
                  <td className="bold nowrap">{formatMoney(shownTotal)}</td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      <div className="card mt">
        <div className="card-header"><h2>Bill records</h2></div>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Flat</th><th>Type</th><th>Bill</th><th>Amount</th><th>Due date</th><th>Status</th><th>Receipt</th></tr>
            </thead>
            <tbody>
              {bills.length === 0 && <tr><td colSpan={7} className="empty">No records.</td></tr>}
              {bills.map((b) => (
                <tr key={b.id}>
                  <td className="bold">{b.flat.flatNumber}</td>
                  <td>{label(b.type)}</td>
                  <td>{b.title}</td>
                  <td className="nowrap">{formatMoney(b.amount)}</td>
                  <td className="nowrap">{formatDate(b.dueDate)}</td>
                  <td><StatusBadge value={b.status} /></td>
                  <td>{b.payment?.receiptNo ?? "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
