// src/app/not-found.js
// Shown when a page or record does not exist (or does not belong to you).

import Link from "next/link";

export default function NotFound() {
  return (
    <div style={{ minHeight: "60vh", display: "grid", placeItems: "center", padding: 24 }}>
      <div className="card" style={{ textAlign: "center", maxWidth: 420 }}>
        <h1 style={{ fontSize: 40 }}>404</h1>
        <p className="muted" style={{ margin: "8px 0 20px" }}>This page does not exist or you do not have access to it.</p>
        <Link href="/" className="btn btn-primary">Go to my dashboard</Link>
      </div>
    </div>
  );
}
