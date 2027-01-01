// src/lib/validation.js
// Small helpers to read and check form values ON THE SERVER.
// Never trust the browser: these checks run even if someone bypasses the form.

export function text(formData, name) {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

export function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

// Accepts phone numbers like 01712345678 or +8801712345678
export function isPhone(value) {
  return /^\+?[0-9]{10,14}$/.test(value);
}

// Returns a whole number, or null if the value is not a valid whole number.
export function toInt(value) {
  if (value === "" || value === null || value === undefined) return null;
  const n = Number(value);
  return Number.isInteger(n) ? n : null;
}

// Returns a money amount (max 2 decimals), or null if invalid.
export function toMoney(value) {
  if (value === "" || value === null || value === undefined) return null;
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n * 100) / 100;
}

export function oneOf(value, allowed) {
  return allowed.includes(value) ? value : null;
}
