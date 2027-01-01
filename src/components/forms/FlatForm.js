// src/components/forms/FlatForm.js
// Form used for both "Add flat" and "Edit flat".
// `action` is either createFlat or updateFlat; `flat` is empty when adding.

"use client";

import Link from "next/link";
import { useFormAction } from "@/lib/useFormAction";
import SubmitButton from "@/components/ui/SubmitButton";
import FieldError from "@/components/ui/FieldError";

export default function FlatForm({ action, flat, residents }) {
  const [state, handleSubmit, isPending] = useFormAction(action);
  const errors = state.errors ?? {};
  // After a failed submit, show what the admin typed; otherwise the saved values.
  const v = state.values ?? {
    flatNumber: flat?.flatNumber ?? "",
    floor: flat?.floor ?? "",
    sizeSqft: flat?.sizeSqft ?? "",
    monthlyRent: flat?.monthlyRent ?? "",
    ownerId: flat?.ownerId ?? "",
    tenantId: flat?.tenantId ?? "",
  };

  const owners = residents.filter((r) => r.residentType === "OWNER");
  const tenants = residents.filter((r) => r.residentType === "TENANT");

  return (
    <form onSubmit={handleSubmit} className="form card" noValidate>
      {flat && <input type="hidden" name="id" value={flat.id} />}
      {Object.keys(errors).length > 0 && <div className="alert alert-error">Please fix the errors below.</div>}

      <div className="form-row">
        <div className="field">
          <label htmlFor="flatNumber">Flat number</label>
          <input id="flatNumber" name="flatNumber" className="input" placeholder="A-1" defaultValue={v.flatNumber} />
          <FieldError errors={errors} name="flatNumber" />
        </div>
        <div className="field">
          <label htmlFor="floor">Floor</label>
          <input id="floor" name="floor" type="number" min="0" className="input" defaultValue={v.floor} />
          <FieldError errors={errors} name="floor" />
        </div>
      </div>

      <div className="form-row">
        <div className="field">
          <label htmlFor="sizeSqft">Size (square feet)</label>
          <input id="sizeSqft" name="sizeSqft" type="number" min="100" className="input" defaultValue={v.sizeSqft} />
          <FieldError errors={errors} name="sizeSqft" />
        </div>
        <div className="field">
          <label htmlFor="monthlyRent">Monthly rent (Tk)</label>
          <input id="monthlyRent" name="monthlyRent" type="number" min="0" step="0.01" className="input" defaultValue={v.monthlyRent} />
          <FieldError errors={errors} name="monthlyRent" />
        </div>
      </div>

      <div className="form-row">
        <div className="field">
          <label htmlFor="ownerId">Owner</label>
          <select id="ownerId" name="ownerId" className="select" defaultValue={String(v.ownerId ?? "")}>
            <option value="">No owner (not registered)</option>
            {owners.map((r) => (
              <option key={r.id} value={r.id}>{r.fullName} ({r.email})</option>
            ))}
          </select>
          <FieldError errors={errors} name="ownerId" />
        </div>
        <div className="field">
          <label htmlFor="tenantId">Current tenant</label>
          <select id="tenantId" name="tenantId" className="select" defaultValue={String(v.tenantId ?? "")}>
            <option value="">No tenant (vacant)</option>
            {tenants.map((r) => (
              <option key={r.id} value={r.id}>{r.fullName} ({r.email})</option>
            ))}
          </select>
          <FieldError errors={errors} name="tenantId" />
        </div>
      </div>

      <p className="small muted">Only approved residents appear in these lists. Residents registered as Owner appear under Owner; Tenants under Current tenant.</p>

      <div className="actions">
        <SubmitButton pending={isPending} pendingText="Saving...">{flat ? "Save changes" : "Add flat"}</SubmitButton>
        <Link href="/admin/flats" className="btn btn-secondary">Cancel</Link>
      </div>
    </form>
  );
}
