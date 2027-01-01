// src/app/resident/notices/page.js
// All notices the admin has made visible.

import { prisma } from "@/lib/prisma";
import { requireResident } from "@/lib/auth";
import { formatDate, label } from "@/lib/format";
import PageHeader from "@/components/ui/PageHeader";

export const metadata = { title: "Notices" };

export default async function ResidentNoticesPage() {
  await requireResident();
  const notices = await prisma.notice.findMany({
    where: { isPublished: true },
    orderBy: { createdAt: "desc" },
  });

  return (
    <>
      <PageHeader title="Notice board" subtitle="Announcements from the building management." />
      {notices.length === 0 && <div className="card empty">No notices right now.</div>}
      {notices.map((n) => (
        <div key={n.id} className="card">
          <div className="card-header">
            <div>
              <h2>{n.title}</h2>
              <div className="small muted">{formatDate(n.createdAt)}</div>
            </div>
            <span className="badge badge-purple">{label(n.category)}</span>
          </div>
          <p style={{ whiteSpace: "pre-wrap" }}>{n.content}</p>
        </div>
      ))}
    </>
  );
}
