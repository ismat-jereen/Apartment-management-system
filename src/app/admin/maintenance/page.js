// src/app/admin/maintenance/page.js
// All maintenance requests with filters by status and category, plus search.

import Link from "next/link";
import { Search } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { formatDate, label } from "@/lib/format";
import PageHeader from "@/components/ui/PageHeader";
import FlashMessage from "@/components/ui/FlashMessage";
import StatusBadge from "@/components/ui/StatusBadge";

export const metadata = { title: "Maintenance requests" };

const STATUS_TABS = [
  { value: "", label: "All" },
  { value: "PENDING", label: "Pending" },
  { value: "IN_PROGRESS", label: "In Progress" },
  { value: "SOLVED", label: "Solved" },
];

export default async function AdminMaintenancePage({ searchParams }) {
  await requireAdmin();
  const params = await searchParams;
  const status = ["PENDING", "IN_PROGRESS", "SOLVED"].includes(params.status) ? params.status : "";
  const category = ["WATER", "ELECTRICITY", "LIFT", "OTHER"].includes(params.category) ? params.category : "";
  const q = (params.q ?? "").trim();

  const where = {};
  if (status) where.status = status;
  if (category) where.category = category;
  if (q) {
    where.OR = [
      { title: { contains: q } },
      { description: { contains: q } },
      { resident: { fullName: { contains: q } } },
      { flat: { flatNumber: { contains: q } } },
    ];
  }

  const [requests, counts] = await Promise.all([
    prisma.maintenanceRequest.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: {
        resident: { select: { id: true, fullName: true, phone: true } },
        flat: { select: { flatNumber: true } },
      },
    }),
    prisma.maintenanceRequest.groupBy({ by: ["status"], _count: true }),
  ]);
  const countFor = (s) => (s ? counts.find((c) => c.status === s)?._count ?? 0 : counts.reduce((a, c) => a + c._count, 0));

  return (
    <>
      <PageHeader title="Maintenance requests" subtitle="Problems reported by residents. Open a request to update its status." />
      <FlashMessage searchParams={params} />

      <div className="tabs">
        {STATUS_TABS.map((t) => (
          <Link
            key={t.value}
            href={`/admin/maintenance${t.value ? `?status=${t.value}` : ""}`}
            className={`tab ${status === t.value ? "tab-active" : ""}`}
          >
            {t.label} ({countFor(t.value)})
          </Link>
        ))}
      </div>

      <div className="card">
        <form className="filters">
          {status && <input type="hidden" name="status" value={status} />}
          <input name="q" className="input grow" placeholder="Search title, description, resident or flat" defaultValue={q} />
          <select name="category" className="select" defaultValue={category}>
            <option value="">All categories</option>
            <option value="WATER">Water</option>
            <option value="ELECTRICITY">Electricity</option>
            <option value="LIFT">Lift</option>
            <option value="OTHER">Other</option>
          </select>
          <button className="btn btn-secondary" type="submit"><Search size={16} /> Filter</button>
        </form>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Problem</th><th>Category</th><th>Resident</th><th>Flat</th><th>Submitted</th><th>Status</th><th></th></tr>
            </thead>
            <tbody>
              {requests.length === 0 && <tr><td colSpan={7} className="empty">No requests found.</td></tr>}
              {requests.map((r) => (
                <tr key={r.id}>
                  <td>
                    <Link href={`/admin/maintenance/${r.id}`} className="bold">{r.title}</Link>
                    <div className="small muted">{r.description.length > 70 ? r.description.slice(0, 70) + "..." : r.description}</div>
                  </td>
                  <td>{label(r.category)}</td>
                  <td>
                    <Link href={`/admin/residents/${r.resident.id}`}>{r.resident.fullName}</Link>
                    <div className="small muted">{r.resident.phone}</div>
                  </td>
                  <td>{r.flat?.flatNumber ?? "-"}</td>
                  <td className="nowrap">{formatDate(r.createdAt)}</td>
                  <td><StatusBadge value={r.status} /></td>
                  <td><Link href={`/admin/maintenance/${r.id}`} className="btn btn-secondary btn-sm">Update</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
