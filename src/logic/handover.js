// The two handover options shown everywhere (web + mobile).
//   pickup = HAND OVER the vehicle to a customer / chauffeur
//   return = RECEIVE the vehicle back (AI checks for new damage)
// Internal ids stay "pickup" / "return" (stored records and the API use them).

export const HANDOVER = {
  pickup: { label: "Hand over vehicle", short: "Hand over", verb: "Hand over", desc: "Give a vehicle to the customer", empty: "No vehicle is waiting to be handed over." },
  return: { label: "Receive vehicle", short: "Receive", verb: "Receive", desc: "Take a vehicle back and check it for damage", empty: "No vehicle is out right now." },
};

// Which handover a vehicle needs now (null = none)
import { stageFor, STAGES } from "./service.js";

export function handoverFor(vehicle, scenario) {
  if (scenario?.fleetLifecycle === "service") return stageFor(vehicle);
  if (vehicle.status === "in_use") return "return";
  if (vehicle.status === "reserved") return "pickup";
  if (vehicle.status === "available" && scenario?.fleetLifecycle === "fleet") return "pickup"; // hotel: hand to a chauffeur any time
  return null;
}

// Vehicles that can be handed over / received now. Reserved and overdue first.
export function vehiclesFor(type, vehicles, scenario) {
  const rank = (v) => (v.status === "reserved" ? 0 : v.dueAt && new Date(v.dueAt) < new Date() ? 0 : 1);
  return vehicles
    .filter((v) => handoverFor(v, scenario) === type)
    .sort((a, b) => rank(a) - rank(b) || new Date(a.dueAt || 0) - new Date(b.dueAt || 0));
}

// Button / title text for any inspection type (service stages or hand over / receive)
export const actionLabel = (type, scenario) => (scenario?.fleetLifecycle === "service" ? STAGES[type]?.label : HANDOVER[type]?.label) || "Inspection";
export const actionShort = (type, scenario) => (scenario?.fleetLifecycle === "service" ? STAGES[type]?.short : HANDOVER[type]?.short) || "Inspect";

// Customer wording per business
export const customerWord = (scenario) => (scenario?.fleetLifecycle === "fleet" ? "guest / chauffeur" : "customer");
