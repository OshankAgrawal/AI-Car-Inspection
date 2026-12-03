// Automobile service station demo data. Each "vehicle" here is one SERVICE VISIT of a customer's car
// (job / RO number comes from the dealer software). Registration numbers and people are fictional.
import { hoursFromNow } from "../logic/format.js";

const CARS = [
  ["hyundai-creta", "Hyundai Creta", "SUV"], ["maruti-swift", "Maruti Suzuki Swift", "Hatchback"], ["kia-seltos", "Kia Seltos", "SUV"],
  ["maruti-baleno", "Maruti Suzuki Baleno", "Premium hatchback"], ["hyundai-i20", "Hyundai i20", "Premium hatchback"],
  ["maruti-brezza", "Maruti Suzuki Brezza", "Compact SUV"], ["tata-tiago", "Tata Tiago", "Budget hatchback"],
  ["hyundai-aura", "Hyundai Aura", "Compact sedan"], ["kia-carens", "Kia Carens", "MPV"], ["maruti-dzire", "Maruti Suzuki Dzire", "Compact sedan"],
];
const PEOPLE = ["Amit Joshi", "Sunita Rao", "Vivek Malhotra", "Neha Kulkarni", "Rohit Sinha", "Pallavi Desai", "Manish Gupta",
  "Kavita Iyer", "Sanjay Mehra", "Deepa Nair", "Arjun Kapoor", "Shreya Bose"];
const ADDR = ["Office · Vijay Nagar", "Home · Palasia", "Office · AB Road", "Home · Saket Nagar", "Home · Rau"];

const visit = (n, status, mode, extra = {}) => {
  const [image, model, category] = CARS[n % CARS.length];
  return {
    id: "s" + n, kind: "visit", image, model, category, reg: `MP09 SV ${4100 + n}`, jobNo: `RO-${24800 + n}`,
    customer: PEOPLE[n % PEOPLE.length], phone: `98${String(26000000 + n * 7919).slice(0, 8)}`, mode,
    ...(mode === "pickup" && { address: ADDR[n % ADDR.length] }), status, openedAt: hoursFromNow(-(n % 6) - 2), ...extra,
  };
};

export default {
  baseline: { recovered: 0 },
  trend: [22, 25, 19, 28, 31, 27, 30], // inspections per day, last 7 days
  vehicles: [
    visit(1, "checkin_due", "dropoff", { info: { Bay: "Dock 1" } }),
    visit(2, "checkin_due", "dropoff"),
    visit(3, "reserved", "pickup", { info: { "Pickup slot": "Today 11:30" } }),
    visit(4, "reserved", "pickup", { info: { "Pickup slot": "Today 15:00" } }),
    visit(5, "in_transit", "pickup"),
    visit(6, "in_use", "dropoff"),
    visit(7, "in_use", "pickup"),
    visit(8, "in_use", "dropoff"),
    visit(9, "review", "dropoff", { heldNext: "available",
      findings: [{ angle: "Dock 1 · Left side", part: "Left rear door", type: "Scratch", severity: "Minor", confidence: 0.88, x: 40, y: 55 }] }),
    visit(10, "out_for_drop", "pickup"),
    visit(11, "available", "dropoff"),
    visit(12, "available", "pickup"),
  ],
};

// Past visits (last 90 days) so the owner dashboard and reports have history
export function serviceHistory() {
  const visits = [], events = [], damages = [];
  const staff = { advisor: ["Kiran Patel", "Farah Khan"], driver: ["Ramesh Yadav", "Sohan Lal"] };
  for (let n = 0; n < 60; n++) {
    const mode = n % 3 === 0 ? "pickup" : "dropoff";
    const start = Date.now() - (2 + n * 1.5) * 86400000;
    const v = { ...visit(20 + n, "available", mode), openedAt: new Date(start).toISOString() };
    visits.push(v);
    const stages = mode === "pickup" ? ["pickup", "arrival", "delivery", "drop"] : ["checkin", "delivery"];
    stages.forEach((st, i) => {
      const by = st === "pickup" || st === "drop" ? staff.driver[n % 2] : staff.advisor[n % 2];
      const at = new Date(start + i * 5 * 3600000).toISOString();
      const label = { pickup: "Pickup inspection", checkin: "Check-in inspection", arrival: "Arrival check", delivery: "Delivery inspection", drop: "Drop inspection" }[st];
      events.push({ id: `sh${n}-${st}`, vehicleId: v.id, title: `${label} sealed`, by, at, charge: 0,
        details: { stage: st, method: st === "pickup" || st === "drop" ? "phone" : "dock", confirm: st === "checkin" ? "whatsapp" : "otp", photos: 5, findings: [] } });
    });
    v.reports = Object.fromEntries(stages.map((st) => [st, { status: "sent", sentAt: v.openedAt, by: "auto", channel: "whatsapp" }]));
    // ~45 % of cars arrive with existing marks (this is what protects the station from false claims)
    if (n % 9 < 4) damages.push({ id: `sh${n}-pre`, vehicleId: v.id, part: ["Front bumper", "Rear bumper", "Left front door", "Right rear quarter"][n % 4],
      type: ["Scratch", "Dent", "Scratch", "Paint"][n % 4], severity: "Minor", status: "noted", stage: stages[0], source: n % 2 ? "ai" : "manual",
      foundAt: v.openedAt, foundBy: stages[0] === "pickup" ? staff.driver[n % 2] : staff.advisor[n % 2], customer: v.customer, estimate: 0, charge: 0,
      history: [{ at: v.openedAt, by: "AI + staff", action: "Pre-existing damage recorded at " + stages[0] }] });
    // A customer complaint later, settled with the check-in proof
    if (n % 9 === 1) damages.push({ id: `sh${n}-claim`, vehicleId: v.id, part: "Rear bumper", type: "Dent", severity: "Minor", status: "rejected", stage: "delivery",
      blame: "In the workshop", complaint: true, source: "manual", foundAt: new Date(start + 2 * 86400000).toISOString(), foundBy: "Customer complaint",
      customer: v.customer, estimate: 0, charge: 0, closedAt: new Date(start + 3 * 86400000).toISOString(),
      history: [{ at: new Date(start + 2 * 86400000).toISOString(), by: "Customer", action: "Complaint: dent after service" },
        { at: new Date(start + 3 * 86400000).toISOString(), by: "Vikas Sharma", action: "Rejected — check-in photos show the dent was already there" }] });
    // Damage that really happened in our care (by stage)
    if (n % 7 === 3) {
      const st = stages[stages.length > 2 ? 1 + (n % 3) : 1];
      const blame = { arrival: "On the road (pickup trip)", delivery: "In the workshop", drop: "On the way back (drop trip)" }[st];
      damages.push({ id: `sh${n}-new`, vehicleId: v.id, part: ["Left mirror", "Front bumper", "Right front door"][n % 3], type: "Scratch", severity: n % 2 ? "Minor" : "Moderate",
        status: "repaired", stage: st, blame, source: "ai", foundAt: new Date(start + 86400000).toISOString(), foundBy: staff.advisor[n % 2],
        pickupBy: st === "delivery" ? "Workshop" : staff.driver[n % 2], customer: v.customer, estimate: n % 2 ? 2500 : 6500, charge: 0, repairCost: n % 2 ? 2200 : 6100,
        closedAt: new Date(start + 2 * 86400000).toISOString(),
        history: [{ at: new Date(start + 86400000).toISOString(), by: "AI + staff", action: `New damage found at ${st}` }, { at: new Date(start + 2 * 86400000).toISOString(), by: "Vikas Sharma", action: "Repaired at our cost" }] });
    }
  }
  return { visits, events, damages };
}
