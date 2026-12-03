// =========================================================
// DASHBOARD NUMBERS
// Each metric is calculated from live store data, so numbers
// change when you complete handovers or reviews.
//   calc(vehicles, events, baseline) → number
//   format → "inr" | "pct" | plain
//   filter → status to open on the Vehicles page when the card is clicked
// =========================================================
import { statusOf } from "./lifecycle.js";

const count = (vehicles, status) => vehicles.filter((v) => statusOf(v) === status).length;
const fleetOnly = (vehicles) => vehicles.filter((v) => v.kind === "fleet" && v.status !== "retired");

export const METRICS = {
  utilisation: {
    label: "Fleet utilisation",
    note: "of vehicles are earning right now",
    format: "pct",
    calc: (vs) => {
      const fleet = fleetOnly(vs);
      const busy = fleet.filter((v) => ["in_use", "overdue"].includes(statusOf(v))).length;
      return fleet.length ? (busy / fleet.length) * 100 : 0;
    },
  },
  available: { label: "Ready to go", note: "vehicles free for booking", filter: "available", calc: (vs) => count(fleetOnly(vs), "available") },
  inUse: { label: "Out on trips", note: "vehicles in use right now", filter: "in_use", calc: (vs) => count(vs, "in_use") + count(vs, "overdue") },
  overdue: { label: "Overdue returns", note: "past expected return time", filter: "overdue", tone: "red", calc: (vs) => count(vs, "overdue") },
  review: { label: "Vehicles in damage review", note: "waiting for a decision", filter: "review", tone: "amber", calc: (vs) => count(vs, "review") },
  // Baseline for the month + any charges made in this demo session
  recovered: {
    format: "inr",
    calc: (vs, events, base) => {
      const ids = new Set(vs.map((v) => v.id));
      return base.recovered + events.filter((e) => ids.has(e.vehicleId)).reduce((sum, e) => sum + (e.charge || 0), 0);
    },
  },
};

// Vehicles that need someone's attention, most urgent first (max 5)
const URGENCY = { overdue: 0, review: 1, maintenance: 2 };
export function attentionList(vehicles) {
  return vehicles
    .filter((v) => statusOf(v) in URGENCY)
    .sort((a, b) => URGENCY[statusOf(a)] - URGENCY[statusOf(b)])
    .slice(0, 5);
}
