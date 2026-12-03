// New service visit. Booking itself lives in the dealer software — here we only note what the inspection needs.
// URL: /visits/new
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Building2, Home } from "lucide-react";
import { useScenario, useStore } from "../logic/store.jsx";

// Model → catalogue photo in public/vehicles (shown on cards and as the demo camera image)
const IMAGES = { "Hyundai Creta": "hyundai-creta", "Maruti Suzuki Swift": "maruti-swift", "Kia Seltos": "kia-seltos", "Maruti Suzuki Baleno": "maruti-baleno", "Hyundai i20": "hyundai-i20", "Maruti Suzuki Brezza": "maruti-brezza", "Toyota Innova": "innova-crysta" };
const CARS = ["Hyundai Creta", "Maruti Suzuki Swift", "Kia Seltos", "Maruti Suzuki Baleno", "Hyundai i20", "Maruti Suzuki Brezza", "Tata Nexon", "Mahindra XUV700", "Toyota Innova", "Honda City", "Other"];

export default function VisitForm() {
  const { user } = useScenario();
  const { actions } = useStore();
  const navigate = useNavigate();
  const [f, setF] = useState({ reg: "", jobNo: "", model: CARS[0], customer: "", phone: "", mode: "dropoff", address: "" });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const ok = f.reg.trim() && f.jobNo.trim() && f.customer.trim() && (f.mode === "dropoff" || f.address.trim());
  const save = () => {
    const id = actions.addVisit({ ...f, reg: f.reg.toUpperCase(), image: IMAGES[f.model] }, user);
    navigate(`/handover/${id}/${f.mode === "pickup" ? "pickup" : "checkin"}`);
  };
  return (
    <div className="handover">
      <p className="eyebrow">New service visit</p>
      <h1>Which car is coming in?</h1>
      <p className="muted">Booking, job card and billing stay in your dealer software. Enter only what the inspection needs.</p>
      <section className="card form-grid">
        <label className="field"><span>Registration no. *</span><input className="mono" value={f.reg} onChange={set("reg")} placeholder="MP09 AB 1234" /></label>
        <label className="field"><span>Job / RO no. (from dealer software) *</span><input value={f.jobNo} onChange={set("jobNo")} placeholder="RO-24901" /></label>
        <label className="field"><span>Car model</span><select value={f.model} onChange={set("model")}>{CARS.map((c) => <option key={c}>{c}</option>)}</select></label>
        <label className="field"><span>Customer name *</span><input value={f.customer} onChange={set("customer")} /></label>
        <label className="field"><span>Customer phone (WhatsApp)</span><input inputMode="tel" value={f.phone} onChange={set("phone")} placeholder="98xxxxxxxx" /></label>
      </section>
      <h2>How does the car come in?</h2>
      <div className="seg-choice big">
        <button className={f.mode === "dropoff" ? "on" : ""} onClick={() => setF({ ...f, mode: "dropoff" })}><Building2 size={18} /> Customer drops it at the station</button>
        <button className={f.mode === "pickup" ? "on" : ""} onClick={() => setF({ ...f, mode: "pickup" })}><Home size={18} /> Home / office pickup by our driver</button>
      </div>
      {f.mode === "pickup" && <label className="field"><span>Pickup address *</span><input value={f.address} onChange={set("address")} placeholder="Office · Vijay Nagar" /></label>}
      <p className="muted small">{f.mode === "pickup" ? "Flow: Pickup (driver, phone) → Arrival check (dock) → service → Delivery (dock) → Drop (driver, phone)." : "Flow: Check-in (dock) → service → Delivery (dock)."}</p>
      <button className="btn primary lg" disabled={!ok} onClick={save}>Open visit & start {f.mode === "pickup" ? "pickup" : "check-in"} inspection</button>
    </div>
  );
}
