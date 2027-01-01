// src/components/forms/LoginForm.js
// The login form. useFormAction sends the form to the login() server action
// and gives us back its result (for example an error message) to display.

"use client";

import { useFormAction } from "@/lib/useFormAction";
import { login } from "@/actions/auth";
import SubmitButton from "@/components/ui/SubmitButton";

export default function LoginForm() {
  const [state, handleSubmit, isPending] = useFormAction(login);

  return (
    <form onSubmit={handleSubmit} className="form">
      {state.error && (
        <div className={`alert ${state.type === "warning" ? "alert-warning" : "alert-error"}`}>{state.error}</div>
      )}

      <div className="field">
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" className="input" defaultValue={state.email} required autoComplete="email" />
      </div>

      <div className="field">
        <label htmlFor="password">Password</label>
        <input id="password" name="password" type="password" className="input" required autoComplete="current-password" />
      </div>

      <SubmitButton pending={isPending} className="btn btn-primary btn-block" pendingText="Logging in...">
        Log in
      </SubmitButton>
    </form>
  );
}
