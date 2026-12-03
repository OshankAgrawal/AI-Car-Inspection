// =========================================================
// DATA STORE (connected to the backend)
// All app data comes from the backend server (server/main.py) and every change is saved there.
// seed() below builds the demo data that is sent to the server on its very first start.
//
// Use it in any component:   const { state, actions } = useStore();
//   state   → { session, vehicles, events, bookings, expenses }
//   actions → login, logout, reset, changeStatus, completeHandover, resolveReview,
//             saveVehicle, addExpense, addBooking
// =========================================================
import { createContext, useContext, useEffect, useState } from "react";
import hotel from "../data/hotel.js";
import rental from "../data/rental.js";
import bike from "../data/bike.js";
import service, { serviceHistory } from "../data/service.js";
import { STAGES, nextStatus, settingsOf, DEFAULT_SETTINGS } from "./service.js";
import { SCENARIOS } from "../data/scenarios.js";
import { generateHistory } from "../data/finance.js";
import { hoursFromNow } from "./format.js";
import { accessLevel } from "./lifecycle.js";
import { api, getSession, setSession } from "./api.js";
import { seedDamages, newDamage, withHistory, isOpenCase } from "./damage.js";

export const DATA = { rental, hotel, bike, service };
// Bump VERSION whenever the shape of the data changes.
// Old saved data with a different version is thrown away and fresh demo data is created.
export const VERSION = 8;

// Tiny fingerprint of a record — shown as the "evidence seal" on sealed handovers.
const seal = (obj) => {
  let h = 5381;
  for (const c of JSON.stringify(obj)) h = (h * 33) ^ c.charCodeAt(0);
  return (h >>> 0).toString(16).toUpperCase().padStart(8, "0");
};

// Timeline entry. Once created it is never edited (audit trail).
function makeEvent(vehicleId, title, by, details = {}, at = new Date().toISOString(), charge = 0) {
  const event = { id: crypto.randomUUID(), vehicleId, title, by, at, details, charge };
  return { ...event, seal: seal(event) };
}

// Fresh demo data built from the files in src/data
export function seed() {
  const vehicles = [];
  const events = [];
  const bookings = [];
  const expenses = [];
  Object.entries(DATA).forEach(([scenario, data]) => {
    data.vehicles.forEach((v, i) => {
      if (scenario === "service") { // customer cars: no fleet finance
        const done = serviceEvents({ ...v, scenario });
        // demo: the latest report of each visit still waits to be sent, earlier ones were sent
        const reports = Object.fromEntries(done.map((e, k) => [e.details.stage, k === done.length - 1 && v.status !== "available" ? { status: "pending", eventId: e.id } : { status: "sent", sentAt: e.at, by: e.by, channel: "whatsapp" }]));
        vehicles.push({ ...v, scenario, reports }); events.push(...done); return;
      }
      // 12 months of bookings + expenses for the reports (see data/finance.js)
      const history = generateHistory(v, scenario);
      vehicles.push({ ...v, scenario, purchaseCost: history.purchaseCost, purchaseDate: history.purchaseDate });
      bookings.push(...history.bookings);
      expenses.push(...history.expenses);
      // The current booking of vehicles that are reserved / in use right now
      if (v.customer && v.dueAt) {
        bookings.push({ id: v.id + "-now", vehicleId: v.id, customer: v.customer, start: hoursFromNow(v.status === "reserved" ? 3 : -20),
          end: v.dueAt, amount: v.price ? v.price * 2 : 3000, km: 0 });
      }
      events.push(makeEvent(v.id, "Inspection passed", "Demo staff", { photos: 12 }, hoursFromNow(-26 - i * 3)));
      if (v.findings) {
        events.push(makeEvent(v.id, "Damage found at handover", "Demo staff", { findings: v.findings }, hoursFromNow(-1 - i * 0.3)));
      }
    });
  });
  // Dummy handover history for staff users (last 7 days) so "My handovers" is not empty
  Object.values(SCENARIOS).forEach((sc) => {
    if (sc.id === "service") return;
    const staff = sc.users.filter((u) => accessLevel(u) === "staff");
    const fleet = vehicles.filter((v) => v.scenario === sc.id);
    for (let n = 0; n < 14; n++) {
      const who = staff[n % staff.length];
      if (!who || !fleet.length) break;
      const type = n % 2 ? "Return" : "Pickup";
      events.push(makeEvent(fleet[n % fleet.length].id, `${type} handover sealed`, who.name, { photos: 12 }, hoursFromNow(-2 - n * 11)));
    }
  });
  const staffByScenario = Object.fromEntries(Object.values(SCENARIOS).map((sc) => [sc.id, sc.users.filter((u) => accessLevel(u) === "staff").map((u) => u.name)]));
  const damages = seedDamages(vehicles, bookings, staffByScenario).map((d) =>
    vehicles.find((v) => v.id === d.vehicleId)?.scenario === "service" ? { ...d, stage: "delivery", blame: "In the workshop", foundBy: "Kiran Patel", pickupBy: "Workshop" } : d);
  // Service station: pre-existing marks on current visits + 90 days of past visits
  vehicles.filter((v) => v.scenario === "service" && v.status !== "reserved" && v.status !== "checkin_due" && Number(v.id.slice(1)) % 2)
    .forEach((v) => damages.push(newDamage({ vehicleId: v.id, part: "Rear bumper", type: "Scratch", severity: "Minor", status: "noted", estimate: 0,
      stage: v.mode === "pickup" ? "pickup" : "checkin", source: "ai", foundAt: v.openedAt, foundBy: v.mode === "pickup" ? "Ramesh Yadav" : "Kiran Patel", customer: v.customer,
      history: [{ at: v.openedAt, by: "AI + staff", action: "Pre-existing damage recorded" }] })));
  const past = serviceHistory();
  past.visits.forEach((v) => vehicles.push({ ...v, scenario: "service" }));
  events.push(...past.events);
  damages.push(...past.damages);
  const settings = [DEFAULT_SETTINGS];
  return { version: VERSION, session: null, vehicles, events, bookings, expenses, damages, settings };
}

const StoreContext = createContext(null);
const EMPTY = { vehicles: [], events: [], bookings: [], expenses: [], damages: [], settings: [] };

// Service station demo: the inspections already done on a current visit (by its status)
function serviceEvents(v) {
  const done = { in_transit: ["pickup"], in_use: v.mode === "pickup" ? ["pickup", "arrival"] : ["checkin"], review: ["checkin"],
    out_for_drop: ["pickup", "arrival", "delivery"], available: v.mode === "pickup" ? ["pickup", "arrival", "delivery", "drop"] : ["checkin", "delivery"] }[v.status] || [];
  return done.map((st, i) => makeEvent(v.id, `${STAGES[st].label} sealed`, STAGES[st].where === "customer" ? "Ramesh Yadav" : "Kiran Patel",
    { stage: st, method: STAGES[st].where === "dock" ? "dock" : "phone", confirm: "otp", photos: 5, findings: [] }, hoursFromNow(-8 + i * 2)));
}

export function StoreProvider({ children }) {
  const [state, setState] = useState({ ...EMPTY, session: getSession() });
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(null);

  // Load this business's records from the server
  const fetchData = async () => {
    const data = await api("/api/state");
    setState((s) => ({ ...s, ...data }));
  };

  // First start: if the server is empty, send it the demo data + demo users
  useEffect(() => {
    (async () => {
      try {
        const { seeded } = await api("/api/status");
        if (!seeded) {
          const users = Object.fromEntries(Object.values(SCENARIOS).map((sc) => [sc.id, sc.users]));
          const { session, version, ...data } = seed();
          await api("/api/seed", { method: "POST", body: { users, data } });
        }
        if (getSession()) await fetchData();
        setReady(true);
      } catch (e) {
        setError(e.message);
      }
    })();
  }, []);

  // Apply a set of changed records locally, then save them on the server.
  // The server seals timeline events; its sealed copies replace ours.
  const commit = (changes) => {
    const merge = (list, items = []) => {
      const byId = new Map(list.map((r) => [r.id, r]));
      items.forEach((r) => byId.set(r.id, { ...byId.get(r.id), ...r }));
      return [...byId.values()];
    };
    setState((s) => ({ ...s, ...Object.fromEntries(Object.keys(EMPTY).map((k) => [k, merge(s[k], changes[k])])) }));
    api("/api/commit", { method: "POST", body: changes })
      .then((r) => setState((s) => ({ ...s, events: merge(s.events, r.events) })))
      .catch((e) => alert("Not saved: " + e.message));
  };
  const withEvent = (vehicleId, title, user, details, charge) => makeEvent(vehicleId, title, user.name, details, undefined, charge);

  // Service station inspection sealed (any stage). First stage: AI marks = pre-existing (customer's).
  // Later stages: anything new is "open" for the Workshop Manager and the car is held at this stage.
  const completeInspection = ({ vehicle, type, stage, details, findings, user }) => {
    const eventId = crypto.randomUUID();
    const now = new Date().toISOString();
    const settings = settingsOf(state);
    const prev = [...state.events].reverse().find((e) => e.vehicleId === vehicle.id && e.details?.stage);
    const damages = findings.map((f) => newDamage({
      vehicleId: vehicle.id, part: f.part, type: f.type, severity: f.severity, confidence: f.confidence, angle: f.angle, x: f.x, y: f.y,
      frame: f.frame, timestamp: f.timestamp, note: f.note, source: f.source || "ai", foundAt: now, foundBy: user.name, handoverType: type, eventId,
      video: details.video, stage: type, customer: vehicle.customer, pickupEventId: prev?.id, pickupBy: prev?.by,
      ...(stage.compare ? { blame: stage.blame } : { status: "noted", estimate: 0 }),
      history: [{ at: now, by: user.name, action: stage.compare ? `New damage found at ${stage.label.toLowerCase()} (${stage.blame})` : `Pre-existing damage recorded at ${stage.label.toLowerCase()}` }],
    }));
    const next = nextStatus(vehicle, type);
    const held = stage.compare && findings.length > 0;
    const auto = settings.send[type] === "auto";
    commit({
      damages,
      vehicles: [{
        ...vehicle, findings, status: held ? "review" : next, heldNext: held ? next : null,
        reports: { ...vehicle.reports, [type]: auto ? { status: "sent", sentAt: now, by: "auto", channel: settings.channel } : { status: "pending", eventId } },
      }],
      events: [{ ...withEvent(vehicle.id, `${stage.label} sealed`, user, { ...details, stage: type, findings }), id: eventId }],
    });
    return vehicle.id;
  };

  const actions = {
    login: async (scenario, user, password) => {
      const r = await api("/api/login", { method: "POST", body: { scenario, name: user.name, password } });
      const session = { scenario: r.scenario, user: r.user, token: r.token };
      setSession(session);
      const data = await api("/api/state"); // load the data first, then open the app (no empty screen)
      setState((s) => ({ ...s, ...data, session }));
    },
    logout: () => {
      api("/api/logout", { method: "POST" }).catch(() => {});
      setSession(null);
      setState({ ...EMPTY, session: null });
    },
    reset: async () => {
      const { session, version, ...data } = seed();
      try { await api("/api/reset", { method: "POST", body: data }); await fetchData(); }
      catch (e) { alert(e.message); }
    },

    // Simple status change from a lifecycle button (no handover wizard needed)
    changeStatus: (vehicle, action, user, customer) =>
      commit({
        damages: vehicle.status === "maintenance" && action.to === "available"
          ? state.damages.filter((d) => d.vehicleId === vehicle.id && d.status === "repair")
            .map((d) => withHistory({ ...d, status: "repaired", closedAt: new Date().toISOString() }, user.name, "Repaired (vehicle marked repaired)"))
          : [],
        vehicles: [{
          ...vehicle,
          status: action.to,
          ...(customer && { customer, dueAt: hoursFromNow(24) }),
          ...(action.to === "available" && { customer: null, dueAt: null }),
        }],
        events: [withEvent(vehicle.id, action.label, user)],
      }),

    // Called when the handover wizard is sealed. Returns the vehicle id.
    // findings = new damage confirmed by staff → one damage record each (status "open")
    completeHandover: ({ vehicle, type, to, details, findings, signedBy, user }) => {
      const stage = vehicle.scenario === "service" ? STAGES[type] : null;
      if (stage) return completeInspection({ vehicle, type, stage, details, findings, user });
      const title = `${type[0].toUpperCase() + type.slice(1)} handover sealed`;
      const eventId = crypto.randomUUID();
      const lastPickup = [...state.events].reverse().find((e) => e.vehicleId === vehicle.id && e.title.startsWith("Pickup handover"));
      const damages = findings.map((f) => newDamage({
        vehicleId: vehicle.id, part: f.part, type: f.type, severity: f.severity, confidence: f.confidence, angle: f.angle,
        x: f.x, y: f.y, frame: f.frame, timestamp: f.timestamp, note: f.note, source: f.source || "ai",
        foundAt: new Date().toISOString(), foundBy: user.name, handoverType: type, eventId,
        video: details.video, pickupEventId: lastPickup?.id, pickupBy: lastPickup?.by,
        customer: type === "pickup" ? null : vehicle.customer,
        history: [{ at: new Date().toISOString(), by: user.name,
          action: type === "pickup" ? "Recorded at pickup (before handing over)" : `Found at return handover (${f.source === "manual" ? "added by staff" : "AI, accepted by staff"})` }],
      }));
      commit({
        damages,
        vehicles: [{
          ...vehicle,
          // Return with new damage → review. Damage noted at pickup is recorded but does not stop the trip.
          status: findings.length && type !== "pickup" ? "review" : to,
          findings,
          ...(type === "pickup" && { customer: signedBy, dueAt: hoursFromNow(24) }),
          ...(type !== "pickup" && { dueAt: null }),
        }],
        events: [{ ...withEvent(vehicle.id, title, user, { ...details, findings, signedBy }), id: eventId }],
      });
      return vehicle.id;
    },

    // Add a new vehicle or update an existing one (from the vehicle form)
    saveVehicle: (vehicle, user) => {
      const old = state.vehicles.find((v) => v.id === vehicle.id);
      commit({
        vehicles: [{ ...old, ...vehicle, scenario: state.session.scenario }],
        events: [withEvent(vehicle.id, old ? "Vehicle details updated" : "Vehicle added to fleet", user)],
      });
    },

    // Record money spent on a vehicle (service, repair, fuel, ...)
    addExpense: (expense, user) =>
      commit({
        expenses: [{ ...expense, id: crypto.randomUUID() }],
        events: [withEvent(expense.vehicleId, `Expense: ${expense.type}`, user, {}, 0)],
      }),

    // New booking → vehicle becomes "reserved" for that customer until the end date
    addBooking: (booking, user) => {
      const v = state.vehicles.find((x) => x.id === booking.vehicleId);
      commit({
        bookings: [{ ...booking, id: crypto.randomUUID(), km: 0 }],
        vehicles: [{ ...v, status: "reserved", customer: booking.customer, dueAt: booking.end }],
        events: [withEvent(booking.vehicleId, `Booked for ${booking.customer}`, user)],
      });
    },

    // ---------- DAMAGE ----------
    // Record damage found outside a handover (yard check, cleaning, customer report)
    addDamage: (fields, user) => {
      const v = state.vehicles.find((x) => x.id === fields.vehicleId);
      const d = newDamage({ ...fields, source: "manual", foundAt: new Date().toISOString(), foundBy: user.name,
        history: [{ at: new Date().toISOString(), by: user.name, action: "Recorded manually", note: fields.note }] });
      commit({
        damages: [d],
        vehicles: v.status === "available" ? [{ ...v, status: "review" }] : [],
        events: [withEvent(v.id, `Damage recorded: ${d.type} · ${d.part}`, user, { findings: [d] })],
      });
      return d.id;
    },

    // Edit details (part, type, severity, estimate, note, customer) — managers
    updateDamage: (damage, changes, user) =>
      commit({ damages: [withHistory({ ...damage, ...changes, severity: changes.severity || damage.severity }, user.name, "Details edited",
        Object.keys(changes).filter((k) => changes[k] !== damage[k]).join(", "))] }),

    // Manager decision on open / disputed damage.
    // outcome: charge | waive | repair | reject | uphold | refund
    decideDamage: (damage, outcome, { amount = 0, note = "" }, user) => {
      const now = new Date().toISOString();
      const titles = {
        charge: `Damage charged to customer`, waive: "Damage closed — no charge", repair: "Damage sent for repair",
        reject: "Damage rejected — not real", uphold: "Dispute rejected — charge upheld", refund: "Dispute accepted — charge refunded",
      };
      const changes = {
        charge: { status: "charged", charge: amount },
        waive: { status: "waived", closedAt: now },
        repair: { status: "repair" },
        reject: { status: "rejected", closedAt: now, charge: 0 },
        uphold: { status: "charged", charge: amount },
        refund: { status: "waived", charge: 0, closedAt: now },
      }[outcome];
      const updated = withHistory({ ...damage, ...changes }, user.name, titles[outcome], note);
      // Money: a charge adds to "recovered", a refund (or changed amount) corrects it
      const delta = outcome === "charge" ? amount : outcome === "uphold" ? amount - (damage.charge || 0) : outcome === "refund" ? -(damage.charge || 0) : 0;
      // Vehicle leaves "Damage review" once none of its damage is waiting for a decision
      const v = state.vehicles.find((x) => x.id === damage.vehicleId);
      const stillOpen = state.damages.some((d) => d.vehicleId === v.id && d.id !== damage.id && d.status === "open");
      const anyRepair = outcome === "repair" || state.damages.some((d) => d.vehicleId === v.id && d.id !== damage.id && d.status === "repair");
      commit({
        damages: [updated],
        vehicles: v.status === "review" && !stillOpen
          ? [v.heldNext ? { ...v, status: v.heldNext, heldNext: null, findings: [] } : { ...v, status: anyRepair ? "maintenance" : "available", findings: [], customer: null }]
          : [],
        events: [withEvent(v.id, `${titles[outcome]}: ${damage.type} · ${damage.part}`, user, { note, damageId: damage.id }, delta)],
      });
    },

    // ---------- Service station ----------
    // New service visit (job / RO number from the dealer software)
    addVisit: (fields, user) => {
      const id = crypto.randomUUID();
      commit({
        vehicles: [{ ...fields, id, kind: "visit", category: fields.category || "Car", scenario: "service", openedAt: new Date().toISOString(),
          status: fields.mode === "pickup" ? "reserved" : "checkin_due" }],
        events: [withEvent(id, `Visit opened · job ${fields.jobNo || "-"} · ${fields.mode === "pickup" ? "home / office pickup" : "drop-off at station"}`, user)],
      });
      return id;
    },
    // Report sent to the customer (manual mode: staff press Send)
    sendReport: (visit, stage, user, channel) =>
      commit({
        vehicles: [{ ...visit, reports: { ...visit.reports, [stage]: { status: "sent", sentAt: new Date().toISOString(), by: user.name, channel } } }],
        events: [withEvent(visit.id, `${STAGES[stage]?.label || "Inspection"} report sent to customer (${channel})`, user)],
      }),
    // Super Admin settings
    saveSettings: (settings) => commit({ settings: [{ ...settings, id: "service-settings" }] }),

    // Customer disagrees with a charge
    disputeDamage: (damage, note, user) =>
      commit({
        damages: [withHistory({ ...damage, status: "disputed" }, user.name, "Customer disputed the charge", note)],
        events: [withEvent(damage.vehicleId, `Charge disputed: ${damage.type} · ${damage.part}`, user, { note, damageId: damage.id })],
      }),

    // Workshop finished. cost > 0 also records a Repair expense.
    markDamageRepaired: (damage, cost, user) => {
      const now = new Date().toISOString();
      commit({
        damages: [withHistory({ ...damage, status: "repaired", closedAt: now, repairCost: cost || undefined }, user.name, "Repaired", cost ? `Actual cost ₹${cost}` : "")],
        expenses: cost ? [{ id: crypto.randomUUID(), vehicleId: damage.vehicleId, type: "Repair", amount: cost, date: now }] : [],
        events: [withEvent(damage.vehicleId, `Repaired: ${damage.type} · ${damage.part}`, user, { damageId: damage.id })],
      });
    },
  };

  if (error) return <div className="empty" style={{ padding: 40 }}><h2>Cannot reach the server</h2><p>{error}</p><p className="muted">Start it with: cd server → uvicorn main:app --port 8000</p></div>;
  if (!ready) return <div className="empty" style={{ padding: 40 }}>Loading…</div>;
  return <StoreContext.Provider value={{ state, actions }}>{children}</StoreContext.Provider>;
}

// Used by the error screen to start fresh
export const clearSavedData = () => setSession(null);

export const useStore = () => useContext(StoreContext);

// Everything for the logged-in business in one call.
export function useScenario() {
  const { state } = useStore();
  const id = state.session?.scenario;
  return {
    scenario: SCENARIOS[id],
    user: state.session?.user,
    data: DATA[id],
    vehicles: state.vehicles.filter((v) => v.scenario === id),
    events: state.events,
    bookings: state.bookings.filter((b) => state.vehicles.find((v) => v.id === b.vehicleId)?.scenario === id),
    expenses: state.expenses,
    damages: state.damages,
  };
}
