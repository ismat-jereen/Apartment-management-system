// src/components/ui/ConfirmButton.js
// A submit button that asks "Are you sure?" before sending the form.
// Used for deletes and other actions that are hard to undo.

"use client";

export default function ConfirmButton({ message, children, className = "btn btn-danger btn-sm" }) {
  function handleClick(event) {
    if (!window.confirm(message)) {
      event.preventDefault(); // stop the form from being submitted
    }
  }

  return (
    <button type="submit" className={className} onClick={handleClick}>
      {children}
    </button>
  );
}
