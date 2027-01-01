// src/app/admin/notices/page.js
// All notices with Edit, Show/Hide and Delete.

import Link from "next/link";
import { Plus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { deleteNotice, toggleNoticePublished } from "@/actions/notices";
import { formatDate, label } from "@/lib/format";
import PageHeader from "@/components/ui/PageHeader";
import FlashMessage from "@/components/ui/FlashMessage";
import StatusBadge from "@/components/ui/StatusBadge";
import ConfirmButton from "@/components/ui/ConfirmButton";

export const metadata = { title: "Notices" };

export default async function AdminNoticesPage({ searchParams }) {
  await requireAdmin();
  const params = await searchParams;

  const notices = await prisma.notice.findMany({
    orderBy: { createdAt: "desc" },
    include: { author: { select: { fullName: true } } },
  });

  return (
    <>
      <PageHeader title="Notice board" subtitle="Notices you publish here are shown to all residents.">
        <Link href="/admin/notices/new" className="btn btn-primary"><Plus size={16} /> New notice</Link>
      </PageHeader>
      <FlashMessage searchParams={params} />

      {notices.length === 0 && <div className="card empty">No notices yet. Create the first one.</div>}

      {notices.map((n) => (
        <div key={n.id} className="card">
          <div className="card-header">
            <div>
              <h2>{n.title}</h2>
              <div className="small muted">{label(n.category)} · {formatDate(n.createdAt)} · by {n.author.fullName}</div>
            </div>
            <StatusBadge value={n.isPublished ? "PUBLISHED" : "HIDDEN"} text={n.isPublished ? "Visible" : "Hidden"} />
          </div>
          <p style={{ whiteSpace: "pre-wrap" }}>{n.content}</p>
          <div className="actions mt">
            <Link href={`/admin/notices/${n.id}/edit`} className="btn btn-secondary btn-sm">Edit</Link>
            <form action={toggleNoticePublished}>
              <input type="hidden" name="id" value={n.id} />
              <button className="btn btn-secondary btn-sm" type="submit">{n.isPublished ? "Hide from residents" : "Make visible"}</button>
            </form>
            <form action={deleteNotice}>
              <input type="hidden" name="id" value={n.id} />
              <ConfirmButton message={`Delete the notice "${n.title}"?`}>Delete</ConfirmButton>
            </form>
          </div>
        </div>
      ))}
    </>
  );
}
