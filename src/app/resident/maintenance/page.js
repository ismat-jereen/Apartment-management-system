// src/app/resident/maintenance/page.js
// Submit a maintenance request and track all of your requests.

import { prisma } from "@/lib/prisma";
import { requireResident } from "@/lib/auth";
import { formatDate, formatDateTime, label } from "@/lib/format";
import PageHeader from "@/components/ui/PageHeader";
import StatusBadge from "@/components/ui/StatusBadge";
import MaintenanceForm from "@/components/forms/MaintenanceForm";

export const metadata = { title: "Maintenance" };

export default async function ResidentMaintenancePage() {
  const user = await requireResident();

  // Only this resident's own requests.
  const requests = await prisma.maintenanceRequest.findMany({
    where: { residentId: user.id },
    orderBy: { createdAt: "desc" },
    include: { flat: { select: { flatNumber: true } } },
  });

  return (
    <>
      <PageHeader title="Maintenance requests" subtitle="Report a problem and follow its progress." />

      <div className="card">
        <div className="card-header"><h2>New request</h2></div>
        <MaintenanceForm />
      </div>

      <div className="card">
        <div className="card-header"><h2>My request history</h2></div>
        {requests.length === 0 ? (
          <p className="empty">You have not submitted any requests yet.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>Problem</th><th>Category</th><th>Flat</th><th>Submitted</th><th>Status</th><th>Admin note</th></tr>
              </thead>
              <tbody>
                {requests.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <div className="bold">{r.title}</div>
                      <div className="small muted">{r.description}</div>
                    </td>
                    <td>{label(r.category)}</td>
                    <td>{r.flat?.flatNumber ?? "-"}</td>
                    <td className="nowrap">{formatDate(r.createdAt)}</td>
                    <td>
                      <StatusBadge value={r.status} />
                      <div className="small muted nowrap">Updated {formatDateTime(r.updatedAt)}</div>
                    </td>
                    <td className="small">{r.adminNote ?? <span className="muted">-</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
