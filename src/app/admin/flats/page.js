// src/app/admin/flats/page.js
// List of all flats with search, plus Add / View / Edit / Delete.

import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { deleteFlat } from "@/actions/flats";
import { formatMoney } from "@/lib/format";
import PageHeader from "@/components/ui/PageHeader";
import FlashMessage from "@/components/ui/FlashMessage";
import ConfirmButton from "@/components/ui/ConfirmButton";

export const metadata = { title: "Flats" };

export default async function FlatsPage({ searchParams }) {
  await requireAdmin();
  const params = await searchParams;
  const q = (params.q ?? "").trim();
  const floor = params.floor ?? "";

  const where = {};
  if (q) {
    where.OR = [
      { flatNumber: { contains: q } },
      { owner: { fullName: { contains: q } } },
      { tenant: { fullName: { contains: q } } },
    ];
  }
  if (floor !== "") where.floor = Number(floor);

  const [flats, floors] = await Promise.all([
    prisma.flat.findMany({
      where,
      orderBy: { flatNumber: "asc" },
      include: {
        owner: { select: { id: true, fullName: true } },
        tenant: { select: { id: true, fullName: true } },
        _count: { select: { bills: { where: { status: "UNPAID" } } } },
      },
    }),
    prisma.flat.findMany({ distinct: ["floor"], select: { floor: true }, orderBy: { floor: "asc" } }),
  ]);

  return (
    <>
      <PageHeader title="Flats" subtitle="All flats in the building, with their owner and current tenant.">
        <Link href="/admin/flats/new" className="btn btn-primary">
          <Plus size={16} /> Add flat
        </Link>
      </PageHeader>

      <FlashMessage searchParams={params} />

      <div className="card">
        <form className="filters">
          <input name="q" className="input grow" placeholder="Search by flat number, owner or tenant" defaultValue={q} />
          <select name="floor" className="select" defaultValue={floor}>
            <option value="">All floors</option>
            {floors.map((f) => (
              <option key={f.floor} value={f.floor}>Floor {f.floor}</option>
            ))}
          </select>
          <button className="btn btn-secondary" type="submit"><Search size={16} /> Search</button>
          {(q || floor) && <Link href="/admin/flats" className="btn btn-secondary">Clear</Link>}
        </form>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Flat</th>
                <th>Floor</th>
                <th>Size</th>
                <th>Monthly rent</th>
                <th>Owner</th>
                <th>Current tenant</th>
                <th>Unpaid bills</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {flats.length === 0 && (
                <tr><td colSpan={8} className="empty">No flats found.</td></tr>
              )}
              {flats.map((flat) => (
                <tr key={flat.id}>
                  <td className="bold"><Link href={`/admin/flats/${flat.id}`}>{flat.flatNumber}</Link></td>
                  <td>{flat.floor}</td>
                  <td className="nowrap">{flat.sizeSqft} sqft</td>
                  <td className="nowrap">{formatMoney(flat.monthlyRent)}</td>
                  <td>{flat.owner ? <Link href={`/admin/residents/${flat.owner.id}`}>{flat.owner.fullName}</Link> : <span className="muted">-</span>}</td>
                  <td>{flat.tenant ? <Link href={`/admin/residents/${flat.tenant.id}`}>{flat.tenant.fullName}</Link> : <span className="muted">Vacant</span>}</td>
                  <td>{flat._count.bills > 0 ? <span className="badge badge-red">{flat._count.bills}</span> : <span className="badge badge-green">0</span>}</td>
                  <td>
                    <div className="actions">
                      <Link href={`/admin/flats/${flat.id}`} className="btn btn-secondary btn-sm">View</Link>
                      <Link href={`/admin/flats/${flat.id}/edit`} className="btn btn-secondary btn-sm">Edit</Link>
                      <form action={deleteFlat}>
                        <input type="hidden" name="id" value={flat.id} />
                        <ConfirmButton message={`Delete flat ${flat.flatNumber}? This cannot be undone.`}>Delete</ConfirmButton>
                      </form>
                    </div>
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
