// src/app/admin/page.js
// Admin dashboard (URL: /admin): statistics, recent activity and a payment overview.

import Link from "next/link";
import { Building2, Users, UserCheck, Wallet, AlertCircle } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { formatMoney, formatDate, monthName, currentPeriod, label } from "@/lib/format";
import PageHeader from "@/components/ui/PageHeader";
import StatCard from "@/components/ui/StatCard";
import StatusBadge from "@/components/ui/StatusBadge";

export const metadata = { title: "Admin Dashboard" };

// Returns the last 6 months as [{ month, year }], oldest first.
function lastSixMonths() {
  const { month, year } = currentPeriod();
  const result = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(year, month - 1 - i, 1);
    result.push({ month: d.getMonth() + 1, year: d.getFullYear() });
  }
  return result;
}

export default async function AdminDashboard() {
  const admin = await requireAdmin();
  const { month, year } = currentPeriod();

  const [
    totalFlats,
    totalResidents,
    pendingApprovals,
    openRequests,
    collectedThisMonth,
    outstandingTotal,
    dueThisMonth,
    recentRequests,
    recentRegistrations,
  ] = await Promise.all([
    prisma.flat.count(),
    prisma.user.count({ where: { role: "RESIDENT", status: "APPROVED" } }),
    prisma.user.count({ where: { role: "RESIDENT", status: "PENDING" } }),
    prisma.maintenanceRequest.count({ where: { status: { not: "SOLVED" } } }),
    prisma.bill.aggregate({ _sum: { amount: true }, where: { month, year, status: "PAID" } }),
    prisma.bill.aggregate({ _sum: { amount: true }, where: { status: "UNPAID" } }),
    prisma.bill.aggregate({ _sum: { amount: true }, where: { month, year, status: "UNPAID" } }),
    prisma.maintenanceRequest.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
      include: { resident: { select: { fullName: true } }, flat: { select: { flatNumber: true } } },
    }),
    prisma.user.findMany({
      where: { role: "RESIDENT" },
      take: 5,
      orderBy: { createdAt: "desc" },
    }),
  ]);

  // Monthly payment overview: paid vs unpaid totals for the last 6 months.
  const months = lastSixMonths();
  const overview = await Promise.all(
    months.map(async (m) => {
      const groups = await prisma.bill.groupBy({
        by: ["status"],
        where: { month: m.month, year: m.year },
        _sum: { amount: true },
      });
      const paid = Number(groups.find((g) => g.status === "PAID")?._sum.amount ?? 0);
      const unpaid = Number(groups.find((g) => g.status === "UNPAID")?._sum.amount ?? 0);
      return { ...m, paid, unpaid, total: paid + unpaid };
    })
  );
  const maxTotal = Math.max(1, ...overview.map((o) => o.total));

  return (
    <>
      <PageHeader title={`Welcome, ${admin.fullName}`} subtitle={`Overview for ${monthName(month)} ${year}`} />

      <div className="grid grid-5">
        <StatCard icon={<Building2 size={22} />} label="Total flats" value={totalFlats} tone="primary" />
        <StatCard icon={<Users size={22} />} label="Registered residents" value={totalResidents} tone="info" />
        <StatCard icon={<UserCheck size={22} />} label="Pending approvals" value={pendingApprovals} tone="warning" />
        <StatCard icon={<Wallet size={22} />} label="Collected this month" value={formatMoney(collectedThisMonth._sum.amount)} tone="success" />
        <StatCard icon={<AlertCircle size={22} />} label="Outstanding bills (all)" value={formatMoney(outstandingTotal._sum.amount)} tone="danger" />
      </div>

      <div className="grid grid-2 mt">
        <div className="card">
          <div className="card-header">
            <h2>Recent maintenance requests</h2>
            <Link href="/admin/maintenance" className="small">View all ({openRequests} open)</Link>
          </div>
          {recentRequests.length === 0 ? (
            <p className="empty">No maintenance requests yet.</p>
          ) : (
            <ul className="list">
              {recentRequests.map((r) => (
                <li key={r.id} className="list-row">
                  <div>
                    <Link href={`/admin/maintenance/${r.id}`} className="bold">{r.title}</Link>
                    <div className="small muted">
                      {r.resident.fullName} · Flat {r.flat?.flatNumber ?? "-"} · {label(r.category)} · {formatDate(r.createdAt)}
                    </div>
                  </div>
                  <StatusBadge value={r.status} />
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <h2>Recent registrations</h2>
            <Link href="/admin/residents?status=PENDING" className="small">Review pending ({pendingApprovals})</Link>
          </div>
          {recentRegistrations.length === 0 ? (
            <p className="empty">No residents yet.</p>
          ) : (
            <ul className="list">
              {recentRegistrations.map((u) => (
                <li key={u.id} className="list-row">
                  <div>
                    <Link href={`/admin/residents/${u.id}`} className="bold">{u.fullName}</Link>
                    <div className="small muted">
                      {label(u.residentType)} · Flat {u.requestedFlatNo ?? "-"} · {formatDate(u.createdAt)}
                    </div>
                  </div>
                  <StatusBadge value={u.status} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="card mt">
        <div className="card-header">
          <h2>Monthly payment overview</h2>
          <div className="legend">
            <span><span className="dot" style={{ background: "var(--success)" }} />Paid</span>
            <span><span className="dot" style={{ background: "#fca5a5" }} />Unpaid</span>
          </div>
        </div>
        <p className="small muted" style={{ marginBottom: 12 }}>
          Due this month: <strong>{formatMoney(dueThisMonth._sum.amount)}</strong>
        </p>
        {overview.map((o) => (
          <div key={`${o.year}-${o.month}`} className="bar-row">
            <span>{monthName(o.month).slice(0, 3)} {o.year}</span>
            <div className="bar-track">
              <div className="bar-paid" style={{ width: `${(o.paid / maxTotal) * 100}%` }} />
              <div className="bar-unpaid" style={{ width: `${(o.unpaid / maxTotal) * 100}%` }} />
            </div>
            <span className="right small">{formatMoney(o.paid)} / {formatMoney(o.total)}</span>
          </div>
        ))}
      </div>
    </>
  );
}
