// Small formatting helpers (Indian locale). Use these instead of formatting by hand.

export const inr = (n) => "₹" + Math.round(n).toLocaleString("en-IN"); // ₹1,25,000
export const pct = (n) => Math.round(n) + "%";

export const date = (d) =>
  new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }); // 26 Nov 2026

export const time = (d) =>
  new Date(d).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false }); // 14:32

// "3 h ago", "in 2 h", "2 d ago"
export function relative(d) {
  const mins = Math.round((new Date(d) - Date.now()) / 60000);
  const abs = Math.abs(mins);
  const text = abs < 60 ? `${abs} min` : abs < 1440 ? `${Math.round(abs / 60)} h` : `${Math.round(abs / 1440)} d`;
  return mins < 0 ? `${text} ago` : `in ${text}`;
}

// Used by demo data so dates are always relative to "now" (data never looks stale).
export const hoursFromNow = (h) => new Date(Date.now() + h * 3600000).toISOString();

// Format a value by type: "inr" | "pct" | "min" | plain number
export function formatValue(value, type) {
  if (type === "inr") return inr(value);
  if (type === "pct") return pct(value);
  if (type === "min") return value.toFixed(1) + " min";
  return Math.round(value).toLocaleString("en-IN");
}
