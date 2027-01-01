// src/components/ui/SubmitButton.js
// A submit button that shows "Please wait..." while the form is being sent.
// Pass `pending` from useFormAction; for simple forms it reads the status itself.

"use client";

import { useFormStatus } from "react-dom";

export default function SubmitButton({ children, className = "btn btn-primary", pendingText = "Please wait...", pending }) {
  const status = useFormStatus();
  const isPending = pending ?? status.pending;
  return (
    <button type="submit" className={className} disabled={isPending}>
      {isPending ? pendingText : children}
    </button>
  );
}
