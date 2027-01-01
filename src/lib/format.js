// src/lib/format.js
// Helpers to show money, dates and labels nicely.

export const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export function monthName(month) {
  return MONTHS[month - 1] ?? "";
}

// Prisma returns Decimal objects for money; Number() turns them into normal numbers.
export function formatMoney(value) {
  const n = Number(value ?? 0);
  return "Tk " + n.toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

export function formatDate(date) {
  if (!date) return "-";
  return new Date(date).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

export function formatDateTime(date) {
  if (!date) return "-";
  return new Date(date).toLocaleString("en-GB", {
    day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
  });
}

export const LABELS = {
  PENDING: "Pending",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  IN_PROGRESS: "In Progress",
  SOLVED: "Solved",
  PAID: "Paid",
  UNPAID: "Unpaid",
  OWNER: "Owner",
  TENANT: "Tenant",
  ADMIN: "Admin",
  RESIDENT: "Resident",
  RENT: "Rent",
  SERVICE_CHARGE: "Service Charge",
  UTILITY: "Utility",
  WATER: "Water",
  ELECTRICITY: "Electricity",
  LIFT: "Lift",
  OTHER: "Other",
  GENERAL: "General",
  MEETING: "Meeting",
  RULES: "Rules",
  EVENT: "Event",
  CASH: "Cash",
  BANK_TRANSFER: "Bank Transfer",
  MOBILE_BANKING: "Mobile Banking",
};

export function label(value) {
  return LABELS[value] ?? value ?? "-";
}

// Current month and year, used as default filter values.
export function currentPeriod() {
  const now = new Date();
  return { month: now.getMonth() + 1, year: now.getFullYear() };
}

// Builds a receipt number like RCPT-2026-4F7K2Q
export function makeReceiptNo() {
  const random = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `RCPT-${new Date().getFullYear()}-${random}`;
}
