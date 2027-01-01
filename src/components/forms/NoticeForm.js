// src/components/forms/NoticeForm.js
// Form used for both "New notice" and "Edit notice".

"use client";

import Link from "next/link";
import { useFormAction } from "@/lib/useFormAction";
import SubmitButton from "@/components/ui/SubmitButton";
import FieldError from "@/components/ui/FieldError";

export default function NoticeForm({ action, notice }) {
  const [state, handleSubmit, isPending] = useFormAction(action);
  const errors = state.errors ?? {};
  const v = state.values ?? {
    title: notice?.title ?? "",
    content: notice?.content ?? "",
    category: notice?.category ?? "GENERAL",
    isPublished: notice?.isPublished ?? true,
  };

  return (
    <form onSubmit={handleSubmit} className="form card" noValidate>
      {notice && <input type="hidden" name="id" value={notice.id} />}

      <div className="form-row">
        <div className="field">
          <label htmlFor="title">Title</label>
          <input id="title" name="title" className="input" defaultValue={v.title} />
          <FieldError errors={errors} name="title" />
        </div>
        <div className="field">
          <label htmlFor="category">Category</label>
          <select id="category" name="category" className="select" defaultValue={v.category}>
            <option value="GENERAL">General</option>
            <option value="MEETING">Meeting</option>
            <option value="RULES">Rules</option>
            <option value="EVENT">Event</option>
          </select>
          <FieldError errors={errors} name="category" />
        </div>
      </div>

      <div className="field">
        <label htmlFor="content">Notice</label>
        <textarea id="content" name="content" className="textarea" rows={7} defaultValue={v.content} />
        <FieldError errors={errors} name="content" />
      </div>

      <label className="checkbox">
        <input type="checkbox" name="isPublished" defaultChecked={v.isPublished} />
        Visible to all residents
      </label>

      <div className="actions">
        <SubmitButton pending={isPending} pendingText="Saving...">{notice ? "Save changes" : "Publish notice"}</SubmitButton>
        <Link href="/admin/notices" className="btn btn-secondary">Cancel</Link>
      </div>
    </form>
  );
}
