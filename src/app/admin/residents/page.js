// src/app/admin/residents/page.js
// All residents with status tabs, search, and quick Approve / Reject buttons.

import Link from "next/link";
import { Search, Check, X } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { approveResident, rejectResident } from "@/actions/residents";
import { formatDate, label } from "@/lib/format";
import PageHeader from "@/components/ui/PageHeader";
import FlashMessage from "@/components/ui/FlashMessage";
import StatusBadge from "@/components/ui/StatusBadge";
import ConfirmButton from "@/components/ui/ConfirmButton";

export const metadata = { title: "Residents" };

const TABS = [
  { value: "", label: "All" },
  { value: "PENDING", label: "Pending" },
  { value: "APPROVED", label: "Approved" },
  { value: "REJECTED", label: "Rejected" },
];

export default async function ResidentsPage({ searchParams }) {
  await requireAdmin();
  const params = await searchParams;
  const status = ["PENDING", "APPROVED", "REJECTED"].includes(params.status) ? params.status : "";
  const q = (params.q ?? "").trim();

  const where = { role: "RESIDENT" };
  if (status) where.status = status;
  if (q) {
    where.OR = [
      { fullName: { contains: q } },
      { email: { contains: q } },
      { phone: { contains: q } },
      { requestedFlatNo: { contains: q } },
    ];
  }

  const [residents, counts] = await Promise.all([
    prisma.user.findMany({
      where,
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
      include: {
        ownedFlat: { select: { flatNumber: true } },
        rentedFlat: { select: { flatNumber: true } },
      },
    }),
    prisma.user.groupBy({ by: ["status"], where: { role: "RESIDENT" }, _count: true }),
  ]);

  const countFor = (s) => (s ? counts.find((c) => c.status === s)?._count ?? 0 : counts.reduce((a, c) => a + c._count, 0));
  const returnTo = `/admin/residents?status=${status}&q=${encodeURIComponent(q)}`;

  return (
    <>
      <PageHeader title="Residents" subtitle="Review registrations, approve or reject them, and assign residents to flats." />
      <FlashMessage searchParams={params} />

      <div className="tabs">
        {TABS.map((t) => (
          <Link
            key={t.value}
            href={`/admin/residents${t.value ? `?status=${t.value}` : ""}`}
            className={`tab ${status === t.value ? "tab-active" : ""}`}
          >
            {t.label} ({countFor(t.value)})
          </Link>
        ))}
      </div>

      <div className="card">
        <form className="filters">
          {status && <input type="hidden" name="status" value={status} />}
          <input name="q" className="input grow" placeholder="Search by name, email, phone or flat" defaultValue={q} />
          <button className="btn btn-secondary" type="submit"><Search size={16} /> Search</button>
        </form>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Contact</th>
                <th>Type</th>
                <th>Requested flat</th>
                <th>Assigned flat</th>
                <th>Registered</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {residents.length === 0 && <tr><td colSpan={8} className="empty">No residents found.</td></tr>}
              {residents.map((r) => {
                const assigned = r.ownedFlat?.flatNumber ?? r.rentedFlat?.flatNumber;
                return (
                  <tr key={r.id}>
                    <td className="bold"><Link href={`/admin/residents/${r.id}`}>{r.fullName}</Link></td>
                    <td>
                      <div>{r.email}</div>
                      <div className="small muted">{r.phone}</div>
                    </td>
                    <td><StatusBadge value={r.residentType} text={label(r.residentType)} /></td>
                    <td>{r.requestedFlatNo ?? "-"}</td>
                    <td>{assigned ?? <span className="muted">Not assigned</span>}</td>
                    <td className="nowrap">{formatDate(r.createdAt)}</td>
                    <td><StatusBadge value={r.status} /></td>
                    <td>
                      <div className="actions">
                        {r.status !== "APPROVED" && (
                          <form action={approveResident}>
                            <input type="hidden" name="id" value={r.id} />
                            <input type="hidden" name="returnTo" value={returnTo} />
                            <button className="btn btn-success btn-sm" type="submit"><Check size={14} /> Approve</button>
                          </form>
                        )}
                        {r.status !== "REJECTED" && (
                          <form action={rejectResident}>
                            <input type="hidden" name="id" value={r.id} />
                            <input type="hidden" name="returnTo" value={returnTo} />
                            <ConfirmButton message={`Reject ${r.fullName}? They will not be able to log in.`}>
                              <X size={14} /> Reject
                            </ConfirmButton>
                          </form>
                        )}
                        <Link href={`/admin/residents/${r.id}`} className="btn btn-secondary btn-sm">View</Link>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
