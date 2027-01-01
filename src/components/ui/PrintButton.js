// src/components/ui/PrintButton.js
// Opens the browser's print dialog (you can also choose "Save as PDF" there).
// It is hidden when printing because of the "no-print" class.

"use client";

import { Printer } from "lucide-react";

export default function PrintButton({ label = "Print receipt", className = "btn btn-primary" }) {
  return (
    <button type="button" className={`${className} no-print`} onClick={() => window.print()}>
      <Printer size={16} /> {label}
    </button>
  );
}
