// =========================================================
// SERVICE STATION — inspection points of one service visit.
// Booking, job card, billing and driver scheduling stay in the dealer software (DMS).
// This app only inspects the car (AI + photos / video) every time it changes hands.
//
//   Drop-off visit :  Check-in (dock) ───────────────────── service ── Delivery (dock)
//   Pickup visit   :  Pickup (customer) → Arrival (dock) ── service ── Delivery (dock) → Drop (customer)
//
// first stage (pickup / checkin): AI marks EXISTING damage → recorded as "pre-existing" (customer's)
// later stages: AI compares with what is on record → anything new = "open", the Workshop Manager decides
// =========================================================

export const STAGES = {
  checkin:  { label: "Check-in inspection", short: "Check-in", where: "dock", role: "advisor", from: "checkin_due", compare: false },
  pickup:   { label: "Pickup inspection",   short: "Pickup",   where: "customer", role: "driver", from: "reserved", compare: false },
  arrival:  { label: "Arrival check",       short: "Arrival",  where: "dock", role: "advisor", from: "in_transit", compare: true, blame: "On the road (pickup trip)" },
  delivery: { label: "Delivery inspection", short: "Delivery", where: "dock", role: "advisor", from: "in_use", compare: true, blame: "In the workshop" },
  drop:     { label: "Drop inspection",     short: "Drop",     where: "customer", role: "driver", from: "out_for_drop", compare: true, blame: "On the way back (drop trip)" },
};
export const STAGE_ORDER = ["pickup", "checkin", "arrival", "delivery", "drop"];
export const stagesOf = (visit) => (visit.mode === "pickup" ? ["pickup", "arrival", "delivery", "drop"] : ["checkin", "delivery"]);

// Which inspection a visit needs now (null = none)
export const stageFor = (visit) => Object.keys(STAGES).find((k) => STAGES[k].from === visit.status) || null;

// Status after a stage is sealed (before any damage hold)
export function nextStatus(visit, stage) {
  if (stage === "pickup") return "in_transit";
  if (stage === "checkin" || stage === "arrival") return "in_use";
  if (stage === "delivery") return visit.mode === "pickup" ? "out_for_drop" : "available";
  return "available"; // drop
}

// Role groups inside the service business
export const isDriver = (user) => user?.role === "Pickup Driver";
export const isAdvisor = (user) => user?.role === "Service Advisor";
export const isSuperAdmin = (user) => user?.role === "Super Admin";
// Stages a person works on (drivers: at the customer; advisors: at the dock; managers: all)
export const myStages = (user) => STAGE_ORDER.filter((s) => (isDriver(user) ? STAGES[s].where === "customer" : isAdvisor(user) ? STAGES[s].where === "dock" : true));

// Super Admin settings (one record per business, collection "settings")
export const DEFAULT_SETTINGS = {
  id: "service-settings",
  scenario: "service",
  capture: { checkin: "dock", arrival: "dock", delivery: "dock", pickup: "phone", drop: "phone" }, // dock | phone
  confirm: { checkin: "whatsapp", arrival: "none", delivery: "otp", pickup: "otp", drop: "otp" },   // otp | whatsapp | none
  send: { checkin: "manual", arrival: "manual", delivery: "manual", pickup: "manual", drop: "manual" }, // manual | auto
  channel: "whatsapp", // whatsapp | sms | link
  cameras: ["Dock 1 · Front", "Dock 1 · Rear", "Dock 1 · Left side", "Dock 1 · Right side", "Dock 1 · Roof"],
};
export const settingsOf = (state) => ({ ...DEFAULT_SETTINGS, ...(state.settings || []).find((s) => s.id === "service-settings") });

export const CAPTURE = { dock: "Dock cameras (automatic)", phone: "Phone / Tab" };
export const CONFIRM = { otp: "OTP", whatsapp: "WhatsApp proof", none: "No confirmation" };
export const CHANNEL = { whatsapp: "WhatsApp", sms: "SMS", link: "Link only" };

// Customer report: link + WhatsApp message (opens WhatsApp with the text ready; staff press send)
export const reportUrl = (visit, stage) => `${window.location.origin}/visit/${visit.id}/report${stage ? `?stage=${stage}` : ""}`;
export function whatsappUrl(visit, stage) {
  const s = STAGES[stage];
  const text = `Hello ${visit.customer || ""}, here is the ${s ? s.label.toLowerCase() : "inspection report"} of your ${visit.model} (${visit.reg}), job ${visit.jobNo || "-"}: ${reportUrl(visit, stage)}`;
  const phone = String(visit.phone || "").replace(/\D/g, "").slice(-10);
  return `https://wa.me/${phone ? "91" + phone : ""}?text=${encodeURIComponent(text)}`;
}

// Reports waiting to be sent (manual mode)
export const pendingReports = (visits) =>
  visits.flatMap((v) => Object.entries(v.reports || {}).filter(([, r]) => r.status === "pending").map(([stage, r]) => ({ visit: v, stage, ...r })));
