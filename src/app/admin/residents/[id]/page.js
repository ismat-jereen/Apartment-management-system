// src/app/admin/residents/[id]/page.js
// One resident's details: approve/reject, assign to a flat, see their requests.

import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import {
  approveResident, rejectResident, assignResidentFlat, unassignResidentFlat, deleteResident,
} from "@/actions/residents";
import { formatDate, label } from "@/lib/format";
import PageHeader from "@/components/ui/PageHeader";
import FlashMessage from "@/components/ui/FlashMessage";
import StatusBadge from "@/components/ui/StatusBadge";
import ConfirmButton from "@/components/ui/ConfirmButton";

export const metadata = { title: "Resident details" };

export default async function ResidentDetailsPage({ params, searchParams }) {
  await requireAdmin();
  const { id } = await params;
  const query = await searchParams;

  const resident = await prisma.user.findUnique({
    where: { id: Number(id) },
    include: {
      ownedFlat: true,
      rentedFlat: true,
      maintenanceRequests: { orderBy: { createdAt: "desc" }, take: 10 },
    },
  });
  if (!resident || resident.role !== "RESIDENT") notFound();

  const flats = await prisma.flat.findMany({
    orderBy: { flatNumber: "asc" },
    include: { owner: { select: { fullName: true } }, tenant: { select: { fullName: true } } },
  });

  const flat = resident.ownedFlat ?? resident.rentedFlat;
  const returnTo = `/admin/residents/${resident.id}`;

  return (
    <>
      <PageHeader title={resident.fullName} subtitle={`Resident since ${formatDate(resident.createdAt)}`}>
        <Link href="/admin/residents" className="btn btn-secondary">Back to residents</Link>
      </PageHeader>
      <FlashMessage searchParams={query} />

      <div className="grid grid-2">
        <div className="card">
          <div className="card-header">
            <h2>Personal information</h2>
            <StatusBadge value={resident.status} />
          </div>
          <dl className="details">
            <dt>Full name</dt><dd>{resident.fullName}</dd>
            <dt>Email</dt><dd>{resident.email}</dd>
            <dt>Phone</dt><dd>{resident.phone}</dd>
            <dt>Owner / Tenant</dt><dd>{label(resident.residentType)}</dd>
            <dt>Requested flat</dt><dd>{resident.requestedFlatNo ?? "-"}</dd>
            <dt>Registration status</dt><dd><StatusBadge value={resident.status} /></dd>
          </dl>

          <div className="actions mt">
            {resident.status !== "APPROVED" && (
              <form action={approveResident}>
                <input type="hidden" name="id" value={resident.id} />
                <input type="hidden" name="returnTo" value={returnTo} />
                <button className="btn btn-success" type="submit">Approve</button>
              </form>
            )}
            {resident.status !== "REJECTED" && (
              <form action={rejectResident}>
                <input type="hidden" name="id" value={resident.id} />
                <input type="hidden" name="returnTo" value={returnTo} />
                <ConfirmButton className="btn btn-danger" message="Reject this resident? They will not be able to log in.">Reject</ConfirmButton>
              </form>
            )}
            <form action={deleteResident}>
              <input type="hidden" name="id" value={resident.id} />
              <input type="hidden" name="returnTo" value={returnTo} />
              <ConfirmButton className="btn btn-danger" message="Delete this resident account permanently? Their maintenance requests will also be deleted.">Delete account</ConfirmButton>
            </form>
          </div>
        </div>

        <div className="card">
          <div className="card-header"><h2>Assigned flat</h2></div>
          {flat ? (
            <>
              <dl className="details">
                <dt>Flat</dt><dd><Link href={`/admin/flats/${flat.id}`}>{flat.flatNumber}</Link></dd>
                <dt>Floor</dt><dd>{flat.floor}</dd>
                <dt>Role in flat</dt><dd>{resident.ownedFlat ? "Owner" : "Tenant"}</dd>
              </dl>
              <form action={unassignResidentFlat} className="mt">
                <input type="hidden" name="id" value={resident.id} />
                <input type="hidden" name="returnTo" value={returnTo} />
                <ConfirmButton className="btn btn-danger btn-sm" message="Remove this resident from the flat?">Remove from flat</ConfirmButton>
              </form>
            </>
          ) : (
            <p className="muted">Not assigned to any flat yet.</p>
          )}

          {resident.status === "APPROVED" ? (
            <form action={assignResidentFlat} className="form mt">
              <input type="hidden" name="id" value={resident.id} />
              <input type="hidden" name="returnTo" value={returnTo} />
              <div className="form-row">
                <div className="field">
                  <label htmlFor="flatId">{flat ? "Move to flat" : "Assign to flat"}</label>
                  <select id="flatId" name="flatId" className="select" defaultValue="">
                    <option value="">Choose a flat</option>
                    {flats.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.flatNumber} · Owner: {f.owner?.fullName ?? "none"} · Tenant: {f.tenant?.fullName ?? "vacant"}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="residentType">As</label>
                  <select id="residentType" name="residentType" className="select" defaultValue={resident.residentType ?? "TENANT"}>
                    <option value="OWNER">Owner</option>
                    <option value="TENANT">Tenant</option>
                  </select>
                </div>
              </div>
              <div><button type="submit" className="btn btn-primary">Save assignment</button></div>
            </form>
          ) : (
            <p className="small muted mt">Approve the resident before assigning a flat.</p>
          )}
        </div>
      </div>

      <div className="card mt">
        <div className="card-header"><h2>Maintenance requests</h2></div>
        {resident.maintenanceRequests.length === 0 ? (
          <p className="empty">No requests from this resident.</p>
        ) : (
          <ul className="list">
            {resident.maintenanceRequests.map((r) => (
              <li key={r.id} className="list-row">
                <div>
                  <Link href={`/admin/maintenance/${r.id}`} className="bold">{r.title}</Link>
                  <div className="small muted">{label(r.category)} · {formatDate(r.createdAt)}</div>
                </div>
                <StatusBadge value={r.status} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
