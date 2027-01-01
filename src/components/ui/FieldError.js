// src/components/ui/FieldError.js
// Red error text under a form field.

export default function FieldError({ errors, name }) {
  const message = errors?.[name];
  if (!message) return null;
  return <span className="field-error">{message}</span>;
}
