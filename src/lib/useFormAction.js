// src/lib/useFormAction.js
// A small custom React hook for our forms.
// It sends the form to a server action and keeps what the user typed/selected
// if the server returns errors. (React's default form handling clears the form
// after every submit, which would reset dropdowns even when there are errors.)

"use client";

import { useActionState, startTransition } from "react";

export function useFormAction(action) {
  const [state, formAction, isPending] = useActionState(action, {});

  function handleSubmit(event) {
    event.preventDefault(); // stop the normal browser submit (page reload)
    const formData = new FormData(event.currentTarget);
    startTransition(() => formAction(formData));
  }

  return [state, handleSubmit, isPending];
}
