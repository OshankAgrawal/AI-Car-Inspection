// =========================================================
// VEHICLE LIFECYCLES
// The ONLY place that decides which status can move to which.
// Buttons on the vehicle page are generated from these tables,
// so a status can never be set to something invalid.
//
//   label    → button text
//   to       → new status
//   handover → opens the handover wizard (pickup | return)
//   roles    → (optional) only these roles see the button
// =========================================================

const MANAGERS = ["Branch Manager", "Owner", "General Manager", "Transport Manager", "Workshop Manager", "Super Admin"];

export const LIFECYCLES = {
  // Self-drive cars and two-wheelers
  rental: {
    available: [{ label: "Reserve", to: "reserved" }, { label: "Retire vehicle", to: "retired", roles: MANAGERS }],
    reserved: [
      { label: "Hand over to customer", handover: "pickup", to: "in_use" },
      { label: "Cancel reservation", to: "available" },
    ],
    in_use: [{ label: "Receive vehicle back", handover: "return", to: "available" }],
    maintenance: [{ label: "Mark repaired", to: "available", roles: MANAGERS }],
    retired: [{ label: "Reactivate", to: "available", roles: MANAGERS }],
  },

  // Hotel guest cars: booked for a guest, handed to a chauffeur, returned and checked
  fleet: {
    available: [{ label: "Book for guest", to: "reserved" }, { label: "Hand over to chauffeur", handover: "pickup", to: "in_use" }, { label: "Retire vehicle", to: "retired", roles: MANAGERS }],
    reserved: [
      { label: "Hand over for trip", handover: "pickup", to: "in_use" },
      { label: "Cancel booking", to: "available" },
    ],
    in_use: [{ label: "Receive vehicle back", handover: "return", to: "available" }],
    maintenance: [{ label: "Mark repaired", to: "available", roles: MANAGERS }],
    retired: [{ label: "Reactivate", to: "available", roles: MANAGERS }],
  },
};

// Service station: the buttons are the inspection points (logic/service.js decides the next status)
LIFECYCLES.service = {
  checkin_due: [{ label: "Check-in inspection", handover: "checkin" }],
  reserved: [{ label: "Pickup inspection", handover: "pickup" }],
  in_transit: [{ label: "Arrival check", handover: "arrival" }],
  in_use: [{ label: "Delivery inspection", handover: "delivery" }],
  out_for_drop: [{ label: "Drop inspection", handover: "drop" }],
};

// How each status looks. tone = colour family from theme.css
export const STATUS = {
  available: { label: "Available", tone: "green" },
  reserved: { label: "Reserved", tone: "blue" },
  in_use: { label: "In use", tone: "blue" },
  overdue: { label: "Overdue", tone: "red" },
  review: { label: "Damage review", tone: "amber" },
  maintenance: { label: "Maintenance", tone: "grey" },
  retired: { label: "Retired", tone: "grey" },
  checkin_due: { label: "Waiting at dock", tone: "amber" },
  in_transit: { label: "On the way to station", tone: "blue" },
  out_for_drop: { label: "Out for drop", tone: "blue" },
};

// "Overdue" is not stored — it is worked out from the due time.
export function statusOf(vehicle) {
  const late = vehicle.status === "in_use" && vehicle.dueAt && new Date(vehicle.dueAt) < new Date();
  return late ? "overdue" : vehicle.status;
}

// Which lifecycle a vehicle follows is set per business in data/scenarios.js
export function lifecycleOf(vehicle, scenario) {
  return scenario.fleetLifecycle;
}

// Buttons the current user may press for this vehicle.
export function actionsFor(vehicle, scenario, user) {
  const table = LIFECYCLES[lifecycleOf(vehicle, scenario)] || {};
  return (table[vehicle.status] || []).filter((a) => !a.roles || a.roles.includes(user.role));
}

export const isManager = (user) => MANAGERS.includes(user.role);

// Owners see money (investment, profit, ROI). Managers see operations. Others see their own work.
const OWNERS = ["Owner", "General Manager", "Super Admin"];
export const accessLevel = (user) => (OWNERS.includes(user.role) ? "owner" : isManager(user) ? "manager" : "staff");
