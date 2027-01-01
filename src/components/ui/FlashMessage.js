// src/components/ui/FlashMessage.js
// Shows ?success=... or ?error=... messages that actions send after a redirect.

export default function FlashMessage({ searchParams }) {
  const success = searchParams?.success;
  const error = searchParams?.error;
  if (!success && !error) return null;
  return <div className={`alert ${error ? "alert-error" : "alert-success"}`}>{error || success}</div>;
}
