// Bookings (rentals) / Guest trips (hotel): list + "New booking" form.
// A booking's status is worked out from its dates: upcoming, active or completed.
import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Link } from "react-router-dom";
import { Plus, Search, X } from "lucide-react";
import { useScenario, useStore } from "../logic/store.jsx";
import { TRIP_RATE } from "../data/finance.js";
import { inr, date } from "../logic/format.js";
import { pop } from "../animations/motion.js";

const DAY = 86400000;
const statusOfBooking = (b) => (new Date(b.start) > new Date() ? "upcoming" : new Date(b.end) >= new Date() ? "active" : "completed");
const TONE = { upcoming: "blue", active: "green", completed: "grey" };

function NewBooking({ onClose }) {
  const { scenario, user, vehicles } = useScenario();
  const { actions } = useStore();
  const free = vehicles.filter((v) => v.status === "available");
  const today = new Date().toISOString().slice(0, 10);
  const [form, setForm] = useState({ vehicleId: free[0]?.id || "", customer: "", start: today, end: today });
  const set = (k, v) => setForm({ ...form, [k]: v });

  const vehicle = vehicles.find((v) => v.id === form.vehicleId);
  const days = Math.max(1, Math.round((new Date(form.end) - new Date(form.start)) / DAY) + 1);
  const amount = scenario.id === "hotel" ? TRIP_RATE[vehicle?.category] || 2500 : days * (vehicle?.price || 0);

  const save = () => {
    actions.addBooking({ ...form, start: new Date(form.start).toISOString(), end: new Date(form.end + "T18:00").toISOString(), amount }, user);
    onClose();
  };

  return (
    <motion.div className="card form-card" {...pop}>
      <div className="row-between"><h2>New {scenario.id === "hotel" ? "guest trip" : "booking"}</h2><button className="btn ghost sm" onClick={onClose}><X size={16} /></button></div>
      {free.length === 0 ? <p className="empty">No vehicles are available right now.</p> : (
        <>
          <div className="form-grid">
            <label className="field"><span>Vehicle</span>
              <select value={form.vehicleId} onChange={(e) => set("vehicleId", e.target.value)}>
                {free.map((v) => <option key={v.id} value={v.id}>{v.model} · {v.reg}</option>)}
              </select>
            </label>
            <label className="field"><span>{scenario.id === "hotel" ? "Guest name / room" : "Customer name"}</span>
              <input value={form.customer} onChange={(e) => set("customer", e.target.value)} />
            </label>
            <label className="field"><span>Start</span><input type="date" value={form.start} onChange={(e) => set("start", e.target.value)} /></label>
            <label className="field"><span>End</span><input type="date" value={form.end} min={form.start} onChange={(e) => set("end", e.target.value)} /></label>
          </div>
          <div className="row-between">
            <p className="muted">{scenario.id === "hotel" ? "Trip charge" : `${days} day(s) ×  ${inr(vehicle?.price || 0)}`} = <strong className="mono">{inr(amount)}</strong></p>
            <button className="btn primary" disabled={!form.customer.trim()} onClick={save}>Confirm booking</button>
          </div>
        </>
      )}
    </motion.div>
  );
}

export default function Bookings() {
  const { scenario, vehicles, bookings } = useScenario();
  const [tab, setTab] = useState("active");
  const [query, setQuery] = useState("");
  const [adding, setAdding] = useState(false);
  const title = scenario.id === "hotel" ? "Guest trips" : "Bookings";

  const list = bookings
    .filter((b) => statusOfBooking(b) === tab)
    .map((b) => ({ ...b, vehicle: vehicles.find((v) => v.id === b.vehicleId) }))
    .filter((b) => (b.customer + b.vehicle?.model + b.vehicle?.reg).toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => (tab === "completed" ? new Date(b.start) - new Date(a.start) : new Date(a.start) - new Date(b.start)))
    .slice(0, 60);

  return (
    <>
      <div className="page-head">
        <div><p className="eyebrow">{bookings.length} in total</p><h1>{title}</h1></div>
        <button className="btn primary" onClick={() => setAdding(true)}><Plus size={16} /> New {scenario.id === "hotel" ? "trip" : "booking"}</button>
      </div>

      <AnimatePresence>{adding && <NewBooking onClose={() => setAdding(false)} />}</AnimatePresence>

      <div className="toolbar">
        <div className="segmented">
          {["upcoming", "active", "completed"].map((s) => <button key={s} className={tab === s ? "on" : ""} onClick={() => setTab(s)}>{s[0].toUpperCase() + s.slice(1)}</button>)}
        </div>
        <label className="search"><Search size={16} /><input placeholder="Search customer or vehicle" value={query} onChange={(e) => setQuery(e.target.value)} /></label>
      </div>

      <div className="card table-card">
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th>Customer</th><th>Vehicle</th><th>From</th><th>To</th><th>Amount</th><th>Status</th></tr></thead>
            <tbody>
              {list.map((b) => (
                <tr key={b.id}>
                  <td><strong>{b.customer}</strong>{b.damage && <span className="badge tone-amber">Damage</span>}</td>
                  <td><Link to={`/vehicles/${b.vehicleId}`}>{b.vehicle?.model}</Link><span className="mono small muted">{b.vehicle?.reg}</span></td>
                  <td>{date(b.start)}</td><td>{date(b.end)}</td><td className="mono">{inr(b.amount)}</td>
                  <td><span className={`badge tone-${TONE[statusOfBooking(b)]}`}>{statusOfBooking(b)}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
          {list.length === 0 && <p className="empty">Nothing here.</p>}
        </div>
      </div>
    </>
  );
}
