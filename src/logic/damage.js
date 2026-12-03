// =========================================================
// DAMAGE — the core of the platform. One record per damage, from detection to closure.
//
// Lifecycle (status):
//   open      → found at a handover, waiting for a manager
//   charged   → customer charged (can be disputed)
//   disputed  → customer disagrees, manager re-checks evidence
//   waived    → closed without charge (wear & tear, goodwill, internal)
//   repair    → vehicle sent to workshop
//   repaired  → fixed, no longer on the vehicle
//   rejected  → AI / staff mistake, not real damage
//
// A damage stays "on the vehicle" until repaired or rejected, so the next handover
// knows it is old damage and nobody is charged twice.
// =========================================================

export const DAMAGE_STATUS = {
  open: { label: "Awaiting review", tone: "amber" },
  disputed: { label: "Disputed", tone: "red" },
  charged: { label: "Charged", tone: "blue" },
  repair: { label: "In repair", tone: "grey" },
  waived: { label: "Closed · no charge", tone: "grey" },
  repaired: { label: "Repaired", tone: "green" },
  rejected: { label: "Rejected", tone: "grey" },
  noted: { label: "Pre-existing", tone: "grey" },
};

export const CAR_PARTS = [
  "Front bumper", "Rear bumper", "Bonnet", "Boot", "Roof", "Windscreen", "Rear glass",
  "Left front door", "Left rear door", "Right front door", "Right rear door",
  "Left front fender", "Right front fender", "Left rear quarter", "Right rear quarter",
  "Left mirror", "Right mirror", "Headlight", "Tail light", "Wheel / tyre", "Interior",
];
export const BIKE_PARTS = ["Front mudguard", "Headlight", "Fuel tank", "Left side panel", "Right side panel", "Seat", "Exhaust",
  "Rear mudguard", "Tail light", "Mirror", "Wheel / tyre", "Handlebar", "Helmet"];
export const DAMAGE_TYPES = ["Scratch", "Dent", "Crack", "Broken", "Paint", "Missing", "Stain / tear", "Other"];
export const SEVERITIES = ["Minor", "Moderate", "Major"];
// Suggested repair cost by severity (always editable)
export const ESTIMATE = { Minor: 2500, Moderate: 6500, Major: 18000 };

export const partsFor = (vehicle) => (vehicle?.category === "Motorcycle" ? BIKE_PARTS : CAR_PARTS);
export const severityOf = (s) => {
  const x = String(s || "").toLowerCase();
  return x.startsWith("maj") || x.startsWith("sev") ? "Major" : x.startsWith("mod") ? "Moderate" : "Minor";
};
export const onVehicle = (d) => !["repaired", "rejected"].includes(d.status);
export const isOpenCase = (d) => ["open", "disputed"].includes(d.status);
const key = (s) => String(s || "").toLowerCase().replace(/[^a-z]/g, "");
// Same part + type already recorded and still on the vehicle → not new damage
export const knownMatch = (finding, damages) =>
  damages.find((d) => onVehicle(d) && d.vehicleId === finding.vehicleId && key(d.part) === key(finding.part) && key(d.type) === key(finding.type));

// Zone on the diagram for a part name
export function zoneOf(part) {
  const p = key(part);
  const side = p.includes("left") ? "l" : p.includes("right") ? "r" : "";
  if (p.includes("frontbumper") || p === "bumper" || p.includes("bumperedge") || p.includes("headlight") || p.includes("frontmudguard")) return "front";
  if (p.includes("rearbumper") || p.includes("taillight") || p.includes("boot") || p.includes("rearmudguard") || p.includes("exhaust")) return "rear";
  if (p.includes("bonnet") || p.includes("hood") || p.includes("windscreen") || p.includes("fueltank") || p.includes("handlebar")) return "hood";
  if (p.includes("roof") || p.includes("rearglass") || p.includes("seat") || p.includes("interior")) return "roof";
  if (p.includes("fender") || p.includes("mirror") || p.includes("frontdoor")) return (side || "l") + "f";
  if (p.includes("quarter") || p.includes("reardoor") || p.includes("sidepanel")) return (side || "l") + "r";
  if (p.includes("door")) return (side || "l") + "f";
  if (p.includes("wheel") || p.includes("tyre")) return "wheels";
  return "roof";
}

export function newDamage(fields) {
  return {
    id: crypto.randomUUID(),
    status: "open",
    severity: "Minor",
    estimate: ESTIMATE[severityOf(fields.severity)] || 2500,
    charge: 0,
    history: [],
    ...fields,
    severity: severityOf(fields.severity),
  };
}

export const withHistory = (d, by, action, note = "") => ({
  ...d,
  history: [...(d.history || []), { at: new Date().toISOString(), by, action, ...(note && { note }) }],
});

// ---------- analytics ----------
const inRange = (d, from, to) => new Date(d.foundAt) >= from && new Date(d.foundAt) <= to;
const group = (list, fn) => {
  const g = {};
  list.forEach((d) => {
    const k = fn(d);
    if (!k) return;
    g[k] = g[k] || { key: k, count: 0, estimate: 0, charged: 0 };
    g[k].count++; g[k].estimate += d.estimate || 0; g[k].charged += d.status === "rejected" ? 0 : d.charge || 0;
  });
  return Object.values(g).sort((a, b) => b.count - a.count || b.estimate - a.estimate);
};

export function damageStats(damages, from = new Date(0), to = new Date()) {
  const real = damages.filter((d) => d.status !== "rejected");
  const period = real.filter((d) => inRange(d, from, to));
  const closed = period.filter((d) => d.closedAt);
  const estimate = period.reduce((t, d) => t + (d.estimate || 0), 0);
  const charged = period.reduce((t, d) => t + (d.charge || 0), 0);
  const chargeable = period.filter((d) => d.customer);
  return {
    count: period.length,
    estimate,
    charged,
    recoveryRate: estimate ? Math.min(100, (charged / estimate) * 100) : 0,
    open: real.filter((d) => d.status === "open").length,
    disputed: real.filter((d) => d.status === "disputed").length,
    inRepair: real.filter((d) => d.status === "repair").length,
    openValue: real.filter(isOpenCase).reduce((t, d) => t + (d.estimate || 0), 0),
    avgDays: closed.length ? closed.reduce((t, d) => t + (new Date(d.closedAt) - new Date(d.foundAt)) / 86400000, 0) / closed.length : 0,
    rejectedRate: damages.length ? (damages.filter((d) => d.status === "rejected").length / damages.length) * 100 : 0,
    chargeableShare: period.length ? (chargeable.length / period.length) * 100 : 0,
    byPart: group(period, (d) => d.part),
    byType: group(period, (d) => d.type),
    byVehicle: group(period, (d) => d.vehicleId),
    byCustomer: group(period, (d) => d.customer),
    byStaff: group(period, (d) => d.pickupBy),
    oldestOpen: real.filter(isOpenCase).sort((a, b) => new Date(a.foundAt) - new Date(b.foundAt))[0],
  };
}

// ---------- demo history (sent to the server on first start) ----------
export function seedDamages(vehicles, bookings, staffByScenario) {
  const out = [];
  const pick = (list, n) => list[n % list.length];
  vehicles.forEach((v) => {
    // Current open cases from the vehicle data (vehicles in "review")
    (v.findings || []).forEach((f) => out.push(newDamage({
      vehicleId: v.id, part: f.part, type: f.type, severity: f.severity, confidence: f.confidence, angle: f.angle, x: f.x, y: f.y,
      source: "ai", foundAt: new Date(Date.now() - 3600000).toISOString(), foundBy: pick(staffByScenario[v.scenario] || ["Demo staff"], 0),
      pickupBy: pick(staffByScenario[v.scenario] || ["Demo staff"], 1), customer: v.customer,
      history: [{ at: new Date(Date.now() - 3600000).toISOString(), by: "AI + staff", action: "Found at return handover, accepted by staff" }],
    })));
  });
  // Past damage from booking history (matches the Repair expenses in the reports)
  bookings.filter((b) => b.damage).forEach((b, n) => {
    const v = vehicles.find((x) => x.id === b.vehicleId);
    if (!v) return;
    const staff = staffByScenario[v.scenario] || ["Demo staff"];
    const parts = partsFor(v);
    const severity = pick(SEVERITIES, n * 7 + 1);
    const estimate = b.recovered ? Math.round(b.recovered / 0.85) : ESTIMATE[severity];
    const daysAgo = (Date.now() - new Date(b.end)) / 86400000;
    const recent = daysAgo < 21;
    const status = recent && n % 3 === 0 ? "disputed" : recent && n % 3 === 1 ? "repair" : "repaired";
    const action = b.recovered ? `Charged to customer ₹${b.recovered}` : "Closed — no charge";
    out.push(newDamage({
      id: `${b.id}-d`, vehicleId: v.id, part: pick(parts, n * 5 + 3), type: pick(DAMAGE_TYPES.slice(0, 5), n * 3 + 1), severity,
      source: n % 4 ? "ai" : "manual", foundAt: b.end, foundBy: pick(staff, n), pickupBy: pick(staff, n + 1), customer: b.customer,
      estimate, charge: b.recovered || 0, status: b.recovered ? (status === "repaired" ? "repaired" : status === "disputed" ? "disputed" : "repair") : status === "disputed" ? "repaired" : status,
      closedAt: status === "repaired" ? new Date(new Date(b.end).getTime() + (2 + (n % 5)) * 86400000).toISOString() : undefined,
      history: [
        { at: b.end, by: pick(staff, n), action: "Found at return handover" },
        { at: new Date(new Date(b.end).getTime() + 86400000).toISOString(), by: "Manager", action },
        ...(status === "disputed" && b.recovered ? [{ at: new Date(new Date(b.end).getTime() + 2 * 86400000).toISOString(), by: "Manager", action: "Customer disputed the charge", note: "Says the scratch was there at pickup" }] : []),
      ],
    }));
  });
  return out;
}
