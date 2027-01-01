// src/app/admin/flats/[id]/page.js
// Flat details and its full payment history (URL: /admin/flats/5).

import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { formatMoney, formatDate, monthName, label } from "@/lib/format";
import PageHeader from "@/components/ui/PageHeader";
import StatusBadge from "@/components/ui/StatusBadge";

export const metadata = { title: "Flat details" };

export default async function FlatDetailsPage({ params }) {
  await requireAdmin();
  const { id } = await params;

  const flat = await prisma.flat.findUnique({
    where: { id: Number(id) },
    include: {
      owner: true,
      tenant: true,
      bills: {
        orderBy: [{ year: "desc" }, { month: "desc" }, { type: "asc" }],
        include: { payment: true },
      },
    },
  });
  if (!flat) notFound();

  const paid = flat.bills.filter((b) => b.status === "PAID").reduce((s, b) => s + Number(b.amount), 0);
  const unpaid = flat.bills.filter((b) => b.status === "UNPAID").reduce((s, b) => s + Number(b.amount), 0);

  return (
    <>
      <PageHeader title={`Flat ${flat.flatNumber}`} subtitle={`Floor ${flat.floor} · ${flat.sizeSqft} sqft`}>
        <Link href={`/admin/flats/${flat.id}/edit`} className="btn btn-secondary">Edit flat</Link>
        <Link href={`/admin/bills?flatId=${flat.id}`} className="btn btn-primary">Manage bills</Link>
      </PageHeader>

      <div className="grid grid-3">
        <div className="card">
          <h2 className="card-header">Flat</h2>
          <dl className="details">
            <dt>Monthly rent</dt><dd>{formatMoney(flat.monthlyRent)}</dd>
            <dt>Total paid</dt><dd>{formatMoney(paid)}</dd>
            <dt>Total unpaid</dt><dd style={{ color: unpaid > 0 ? "var(--danger)" : undefined }}>{formatMoney(unpaid)}</dd>
          </dl>
        </div>
        <div className="card">
          <h2 className="card-header">Owner</h2>
          {flat.owner ? (
            <dl className="details">
              <dt>Name</dt><dd><Link href={`/admin/residents/${flat.owner.id}`}>{flat.owner.fullName}</Link></dd>
              <dt>Phone</dt><dd>{flat.owner.phone}</dd>
              <dt>Email</dt><dd>{flat.owner.email}</dd>
            </dl>
          ) : <p className="muted">No registered owner.</p>}
        </div>
        <div className="card">
          <h2 className="card-header">Current tenant</h2>
          {flat.tenant ? (
            <dl className="details">
              <dt>Name</dt><dd><Link href={`/admin/residents/${flat.tenant.id}`}>{flat.tenant.fullName}</Link></dd>
              <dt>Phone</dt><dd>{flat.tenant.phone}</dd>
              <dt>Email</dt><dd>{flat.tenant.email}</dd>
            </dl>
          ) : <p className="muted">Vacant (no tenant).</p>}
        </div>
      </div>

      <div className="card mt">
        <div className="card-header"><h2>Payment history for this flat</h2></div>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Period</th><th>Type</th><th>Bill</th><th>Amount</th><th>Status</th><th>Paid on</th><th>Receipt</th></tr>
            </thead>
            <tbody>
              {flat.bills.length === 0 && <tr><td colSpan={7} className="empty">No bills for this flat yet.</td></tr>}
              {flat.bills.map((b) => (
                <tr key={b.id}>
                  <td className="nowrap">{monthName(b.month)} {b.year}</td>
                  <td>{label(b.type)}</td>
                  <td>{b.title}</td>
                  <td className="nowrap">{formatMoney(b.amount)}</td>
                  <td><StatusBadge value={b.status} /></td>
                  <td className="nowrap">{b.payment ? formatDate(b.payment.paidAt) : "-"}</td>
                  <td>{b.payment ? <Link href={`/admin/payments/${b.payment.id}`}>{b.payment.receiptNo}</Link> : "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
