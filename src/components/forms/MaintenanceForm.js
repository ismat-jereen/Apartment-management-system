// src/components/forms/MaintenanceForm.js
// Residents use this form to report a problem.

"use client";

import { useEffect, useRef } from "react";
import { useFormAction } from "@/lib/useFormAction";
import { submitMaintenanceRequest } from "@/actions/maintenance";
import SubmitButton from "@/components/ui/SubmitButton";
import FieldError from "@/components/ui/FieldError";

export default function MaintenanceForm() {
  const [state, handleSubmit, isPending] = useFormAction(submitMaintenanceRequest);
  const errors = state.errors ?? {};
  const v = state.values ?? {};
  const formRef = useRef(null);

  // Clear the form after a successful submit.
  useEffect(() => {
    if (state.success) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="form" noValidate>
      {state.success && <div className="alert alert-success">{state.success}</div>}

      <div className="form-row">
        <div className="field">
          <label htmlFor="category">Problem category</label>
          <select id="category" name="category" className="select" defaultValue={v.category ?? ""}>
            <option value="">Select a category</option>
            <option value="WATER">Water</option>
            <option value="ELECTRICITY">Electricity</option>
            <option value="LIFT">Lift</option>
            <option value="OTHER">Other</option>
          </select>
          <FieldError errors={errors} name="category" />
        </div>
        <div className="field">
          <label htmlFor="title">Short title</label>
          <input id="title" name="title" className="input" placeholder="e.g. Bathroom pipe leaking" defaultValue={v.title} />
          <FieldError errors={errors} name="title" />
        </div>
      </div>

      <div className="field">
        <label htmlFor="description">Problem details</label>
        <textarea id="description" name="description" className="textarea" placeholder="Describe the problem, where it is and since when." defaultValue={v.description} />
        <FieldError errors={errors} name="description" />
      </div>

      <div><SubmitButton pending={isPending} pendingText="Submitting...">Submit request</SubmitButton></div>
    </form>
  );
}
