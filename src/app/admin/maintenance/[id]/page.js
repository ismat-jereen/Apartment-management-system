// src/app/admin/maintenance/[id]/page.js
// One maintenance request: resident details, the problem, and the status update form.

import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { updateMaintenanceStatus } from "@/actions/maintenance";
import { formatDateTime, label } from "@/lib/format";
import PageHeader from "@/components/ui/PageHeader";
import FlashMessage from "@/components/ui/FlashMessage";
import StatusBadge from "@/components/ui/StatusBadge";
import SubmitButton from "@/components/ui/SubmitButton";

export const metadata = { title: "Maintenance request" };

export default async function MaintenanceDetailsPage({ params, searchParams }) {
  await requireAdmin();
  const { id } = await params;
  const query = await searchParams;

  const request = await prisma.maintenanceRequest.findUnique({
    where: { id: Number(id) },
    include: { resident: true, flat: true },
  });
  if (!request) notFound();

  return (
    <>
      <PageHeader title={request.title} subtitle={`Request #${request.id} · ${label(request.category)}`}>
        <Link href="/admin/maintenance" className="btn btn-secondary">Back to requests</Link>
      </PageHeader>
      <FlashMessage searchParams={query} />

      <div className="grid grid-2">
        <div className="card">
          <div className="card-header">
            <h2>Problem</h2>
            <StatusBadge value={request.status} />
          </div>
          <dl className="details">
            <dt>Category</dt><dd>{label(request.category)}</dd>
            <dt>Submitted</dt><dd>{formatDateTime(request.createdAt)}</dd>
            <dt>Last updated</dt><dd>{formatDateTime(request.updatedAt)}</dd>
          </dl>
          <p className="mt" style={{ whiteSpace: "pre-wrap" }}>{request.description}</p>
        </div>

        <div className="card">
          <div className="card-header"><h2>Resident</h2></div>
          <dl className="details">
            <dt>Name</dt><dd><Link href={`/admin/residents/${request.resident.id}`}>{request.resident.fullName}</Link></dd>
            <dt>Phone</dt><dd>{request.resident.phone}</dd>
            <dt>Email</dt><dd>{request.resident.email}</dd>
            <dt>Flat</dt><dd>{request.flat ? <Link href={`/admin/flats/${request.flat.id}`}>{request.flat.flatNumber}</Link> : "-"}</dd>
          </dl>
        </div>
      </div>

      <div className="card mt">
        <div className="card-header"><h2>Update status</h2></div>
        <form action={updateMaintenanceStatus} className="form">
          <input type="hidden" name="id" value={request.id} />
          <div className="form-row">
            <div className="field">
              <label htmlFor="status">Status</label>
              <select id="status" name="status" className="select" defaultValue={request.status}>
                <option value="PENDING">Pending</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="SOLVED">Solved</option>
              </select>
            </div>
          </div>
          <div className="field">
            <label htmlFor="adminNote">Note for the resident (optional)</label>
            <textarea id="adminNote" name="adminNote" className="textarea" defaultValue={request.adminNote ?? ""} placeholder="e.g. Plumber will visit tomorrow at 11 AM." />
          </div>
          <div><SubmitButton pendingText="Saving...">Save update</SubmitButton></div>
        </form>
      </div>
    </>
  );
}
