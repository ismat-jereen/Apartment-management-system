// src/components/forms/RegisterForm.js
// The resident registration form. Errors come back from the server action
// and are shown under each field.

"use client";

import { useFormAction } from "@/lib/useFormAction";
import { registerResident } from "@/actions/auth";
import SubmitButton from "@/components/ui/SubmitButton";
import FieldError from "@/components/ui/FieldError";

export default function RegisterForm({ flats }) {
  const [state, handleSubmit, isPending] = useFormAction(registerResident);
  const values = state.values ?? {};
  const errors = state.errors ?? {};

  return (
    <form onSubmit={handleSubmit} className="form" noValidate>
      {Object.keys(errors).length > 0 && <div className="alert alert-error">Please fix the errors below.</div>}

      <div className="field">
        <label htmlFor="fullName">Full name</label>
        <input id="fullName" name="fullName" className="input" defaultValue={values.fullName} />
        <FieldError errors={errors} name="fullName" />
      </div>

      <div className="form-row">
        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" className="input" defaultValue={values.email} />
          <FieldError errors={errors} name="email" />
        </div>
        <div className="field">
          <label htmlFor="phone">Phone number</label>
          <input id="phone" name="phone" className="input" placeholder="01712345678" defaultValue={values.phone} />
          <FieldError errors={errors} name="phone" />
        </div>
      </div>

      <div className="form-row">
        <div className="field">
          <label htmlFor="flatNumber">Flat number</label>
          <select id="flatNumber" name="flatNumber" className="select" defaultValue={values.flatNumber ?? ""}>
            <option value="">Select your flat</option>
            {flats.map((flat) => (
              <option key={flat.flatNumber} value={flat.flatNumber}>
                {flat.flatNumber} (Floor {flat.floor})
              </option>
            ))}
          </select>
          <FieldError errors={errors} name="flatNumber" />
        </div>
        <div className="field">
          <label htmlFor="residentType">I am the</label>
          <select id="residentType" name="residentType" className="select" defaultValue={values.residentType ?? ""}>
            <option value="">Select</option>
            <option value="OWNER">Owner</option>
            <option value="TENANT">Tenant</option>
          </select>
          <FieldError errors={errors} name="residentType" />
        </div>
      </div>

      <div className="form-row">
        <div className="field">
          <label htmlFor="password">Password</label>
          <input id="password" name="password" type="password" className="input" autoComplete="new-password" />
          <FieldError errors={errors} name="password" />
        </div>
        <div className="field">
          <label htmlFor="confirmPassword">Confirm password</label>
          <input id="confirmPassword" name="confirmPassword" type="password" className="input" autoComplete="new-password" />
          <FieldError errors={errors} name="confirmPassword" />
        </div>
      </div>

      <p className="small muted">Registration status: new accounts start as <strong>Pending</strong> until the admin approves them.</p>

      <SubmitButton pending={isPending} className="btn btn-primary btn-block" pendingText="Creating account...">
        Create account
      </SubmitButton>
    </form>
  );
}
