// src/app/resident/flat/page.js
// The resident's own flat information.

import { requireResident, getResidentFlat } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatMoney, label } from "@/lib/format";
import PageHeader from "@/components/ui/PageHeader";

export const metadata = { title: "My Flat" };

export default async function ResidentFlatPage() {
  const user = await requireResident();
  const flat = await getResidentFlat(user.id);

  if (!flat) {
    return (
      <>
        <PageHeader title="My flat" />
        <div className="card empty">
          You have not been assigned to a flat yet. You asked for flat <strong>{user.requestedFlatNo ?? "-"}</strong>. The admin will assign it soon.
        </div>
      </>
    );
  }

  const [billCount, unpaidCount] = await Promise.all([
    prisma.bill.count({ where: { flatId: flat.id } }),
    prisma.bill.count({ where: { flatId: flat.id, status: "UNPAID" } }),
  ]);

  return (
    <>
      <PageHeader title={`Flat ${flat.flatNumber}`} subtitle={`You are the ${label(user.residentType).toLowerCase()} of this flat.`} />

      <div className="grid grid-3">
        <div className="card">
          <div className="card-header"><h2>Flat details</h2></div>
          <dl className="details">
            <dt>Flat number</dt><dd>{flat.flatNumber}</dd>
            <dt>Floor</dt><dd>{flat.floor}</dd>
            <dt>Size</dt><dd>{flat.sizeSqft} sqft</dd>
            <dt>Monthly rent</dt><dd>{formatMoney(flat.monthlyRent)}</dd>
            <dt>Bills on record</dt><dd>{billCount} ({unpaidCount} unpaid)</dd>
          </dl>
        </div>
        <div className="card">
          <div className="card-header"><h2>Owner</h2></div>
          {flat.owner ? (
            <dl className="details">
              <dt>Name</dt><dd>{flat.owner.fullName}</dd>
              <dt>Phone</dt><dd>{flat.owner.phone}</dd>
              <dt>Email</dt><dd>{flat.owner.email}</dd>
            </dl>
          ) : <p className="muted">No registered owner.</p>}
        </div>
        <div className="card">
          <div className="card-header"><h2>Current tenant</h2></div>
          {flat.tenant ? (
            <dl className="details">
              <dt>Name</dt><dd>{flat.tenant.fullName}</dd>
              <dt>Phone</dt><dd>{flat.tenant.phone}</dd>
              <dt>Email</dt><dd>{flat.tenant.email}</dd>
            </dl>
          ) : <p className="muted">No tenant.</p>}
        </div>
      </div>
    </>
  );
}
