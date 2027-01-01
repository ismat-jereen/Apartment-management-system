// src/components/ui/StatusBadge.js
// A coloured label for statuses (Pending, Paid, Solved...).

import { label } from "@/lib/format";

const COLORS = {
  PENDING: "yellow",
  APPROVED: "green",
  REJECTED: "red",
  IN_PROGRESS: "blue",
  SOLVED: "green",
  PAID: "green",
  UNPAID: "red",
  OWNER: "purple",
  TENANT: "blue",
  PUBLISHED: "green",
  HIDDEN: "gray",
};

export default function StatusBadge({ value, text }) {
  const color = COLORS[value] ?? "gray";
  return <span className={`badge badge-${color}`}>{text ?? label(value)}</span>;
}
