// src/app/resident/page.js
// Resident dashboard (URL: /resident): welcome, flat card, bills, requests, notices, payments.

import Link from "next/link";
import { Home, Wallet, AlertCircle, Wrench } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireResident, getResidentFlat } from "@/lib/auth";
import { formatMoney, formatDate, monthName, label, currentPeriod } from "@/lib/format";
import PageHeader from "@/components/ui/PageHeader";
import StatCard from "@/components/ui/StatCard";
import StatusBadge from "@/components/ui/StatusBadge";

export const metadata = { title: "My Dashboard" };

export default async function ResidentDashboard() {
  const user = await requireResident();
  const flat = await getResidentFlat(user.id);
  const { month, year } = currentPeriod();

  // Every query below is limited to THIS resident's flat or THIS resident's id.
  const flatFilter = { flatId: flat?.id ?? -1 };

  const [paidAgg, unpaidAgg, thisMonthBills, requests, notices, recentPayments] = await Promise.all([
    prisma.bill.aggregate({ _sum: { amount: true }, where: { ...flatFilter, status: "PAID" } }),
    prisma.bill.aggregate({ _sum: { amount: true }, where: { ...flatFilter, status: "UNPAID" } }),
    prisma.bill.findMany({ where: { ...flatFilter, month, year }, orderBy: { type: "asc" } }),
    prisma.maintenanceRequest.findMany({ where: { residentId: user.id }, orderBy: { createdAt: "desc" }, take: 4 }),
    prisma.notice.findMany({ where: { isPublished: true }, orderBy: { createdAt: "desc" }, take: 3 }),
    prisma.payment.findMany({
      where: { bill: flatFilter },
      orderBy: { paidAt: "desc" },
      take: 5,
      include: { bill: true },
    }),
  ]);

  const openRequests = requests.filter((r) => r.status !== "SOLVED").length;
  const thisMonthTotal = thisMonthBills.reduce((s, b) => s + Number(b.amount), 0);
  const thisMonthPaid = thisMonthBills.filter((b) => b.status === "PAID").reduce((s, b) => s + Number(b.amount), 0);

  return (
    <>
      <PageHeader
        title={`Welcome back, ${user.fullName.split(" ")[0]}!`}
        subtitle={flat ? `Flat ${flat.flatNumber} · ${label(user.residentType)}` : "Your flat has not been assigned yet."}
      />

      {!flat && (
        <div className="alert alert-info">
          Your account is approved, but the admin has not assigned you to a flat yet. Bills will appear here once you are assigned.
        </div>
      )}

      <div className="grid grid-4">
        <StatCard icon={<Home size={22} />} label="My flat" value={flat?.flatNumber ?? "-"} tone="primary" />
        <StatCard icon={<AlertCircle size={22} />} label="Total unpaid" value={formatMoney(unpaidAgg._sum.amount)} tone="danger" />
        <StatCard icon={<Wallet size={22} />} label="Total paid" value={formatMoney(paidAgg._sum.amount)} tone="success" />
        <StatCard icon={<Wrench size={22} />} label="Open requests" value={openRequests} tone="warning" />
      </div>

      <div className="grid grid-2 mt">
        <div className="card">
          <div className="card-header">
            <h2>Personal information</h2>
          </div>
          <dl className="details">
            <dt>Full name</dt><dd>{user.fullName}</dd>
            <dt>Email</dt><dd>{user.email}</dd>
            <dt>Phone</dt><dd>{user.phone}</dd>
            <dt>Resident type</dt><dd>{label(user.residentType)}</dd>
            <dt>Account status</dt><dd><StatusBadge value={user.status} /></dd>
          </dl>
        </div>

        <div className="card">
          <div className="card-header">
            <h2>Flat information</h2>
            <Link href="/resident/flat" className="small">Details</Link>
          </div>
          {flat ? (
            <dl className="details">
              <dt>Flat number</dt><dd>{flat.flatNumber}</dd>
              <dt>Floor</dt><dd>{flat.floor}</dd>
              <dt>Size</dt><dd>{flat.sizeSqft} sqft</dd>
              <dt>Monthly rent</dt><dd>{formatMoney(flat.monthlyRent)}</dd>
              <dt>Owner</dt><dd>{flat.owner?.fullName ?? "-"}</dd>
              <dt>Tenant</dt><dd>{flat.tenant?.fullName ?? "Vacant"}</dd>
            </dl>
          ) : (
            <p className="empty">Not assigned yet.</p>
          )}
        </div>
      </div>

      <div className="grid grid-2 mt">
        <div className="card">
          <div className="card-header">
            <h2>Bills for {monthName(month)} {year}</h2>
            <Link href="/resident/bills" className="small">All bills</Link>
          </div>
          {thisMonthBills.length === 0 ? (
            <p className="empty">No bills for this month yet.</p>
          ) : (
            <>
              <ul className="list">
                {thisMonthBills.map((b) => (
                  <li key={b.id} className="list-row">
                    <div>
                      <div className="bold">{b.title}</div>
                      <div className="small muted">{label(b.type)} · Due {formatDate(b.dueDate)}</div>
                    </div>
                    <div className="actions">
                      <span className="nowrap">{formatMoney(b.amount)}</span>
                      <StatusBadge value={b.status} />
                    </div>
                  </li>
                ))}
              </ul>
              <p className="small mt">
                Paid <strong>{formatMoney(thisMonthPaid)}</strong> of <strong>{formatMoney(thisMonthTotal)}</strong>
              </p>
            </>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <h2>My maintenance requests</h2>
            <Link href="/resident/maintenance" className="small">New request</Link>
          </div>
          {requests.length === 0 ? (
            <p className="empty">You have not submitted any requests.</p>
          ) : (
            <ul className="list">
              {requests.map((r) => (
                <li key={r.id} className="list-row">
                  <div>
                    <div className="bold">{r.title}</div>
                    <div className="small muted">{label(r.category)} · {formatDate(r.createdAt)}</div>
                  </div>
                  <StatusBadge value={r.status} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="grid grid-2 mt">
        <div className="card">
          <div className="card-header">
            <h2>Recent notices</h2>
            <Link href="/resident/notices" className="small">All notices</Link>
          </div>
          {notices.length === 0 ? (
            <p className="empty">No notices.</p>
          ) : (
            <ul className="list">
              {notices.map((n) => (
                <li key={n.id}>
                  <div className="list-row">
                    <span className="bold">{n.title}</span>
                    <span className="badge badge-purple">{label(n.category)}</span>
                  </div>
                  <div className="small muted">{formatDate(n.createdAt)}</div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <h2>Payment history</h2>
            <span className="simulated-tag">Simulated</span>
          </div>
          {recentPayments.length === 0 ? (
            <p className="empty">No payments yet.</p>
          ) : (
            <ul className="list">
              {recentPayments.map((p) => (
                <li key={p.id} className="list-row">
                  <div>
                    <Link href={`/resident/receipts/${p.id}`} className="bold">{p.bill.title}</Link>
                    <div className="small muted">{monthName(p.bill.month)} {p.bill.year} · {p.receiptNo}</div>
                  </div>
                  <span className="nowrap">{formatMoney(p.amount)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </>
  );
}
