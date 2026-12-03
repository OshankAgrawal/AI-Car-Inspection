// One vehicle: photo, status, allowed actions, key facts and full activity timeline.
import { useState } from "react";
import { motion } from "motion/react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Pencil, Plus } from "lucide-react";
import DamageMap from "../components/DamageMap.jsx";
import { StageTracker, ReportActions } from "../components/service.jsx";
import { STAGES, stagesOf, settingsOf } from "../logic/service.js";
import { useStore as useStoreSvc } from "../logic/store.jsx";
import { DamageRow, DamageForm } from "../components/damage.jsx";
import { onVehicle } from "../logic/damage.js";
import { useScenario, useStore } from "../logic/store.jsx";
import { actionsFor, accessLevel } from "../logic/lifecycle.js";
import { vehicleRow } from "../logic/reports.js";
import ExpenseForm from "../components/ExpenseForm.jsx";
import { inr, date, time } from "../logic/format.js";
import VehicleImage from "../components/VehicleImage.jsx";
import Timeline from "../components/Timeline.jsx";
import { StatusBadge, Plate } from "../components/ui.jsx";
import { fadeUp } from "../animations/motion.js";

export default function VehicleDetail() {
  const { id } = useParams();
  const { scenario, user, vehicles, events, bookings, expenses, damages } = useScenario();
  const [recording, setRecording] = useState(false);
  const { actions } = useStore();
  const navigate = useNavigate();
  const [customer, setCustomer] = useState(""); // used by the "Reserve" action

  const vehicle = vehicles.find((v) => v.id === id);
  if (!vehicle) return <p className="empty">Vehicle not found (it may have been released). <Link to="/vehicles">Back to list</Link></p>;

  const history = events.filter((e) => e.vehicleId === vehicle.id);
  const vehicleDamage = damages.filter((d) => d.vehicleId === vehicle.id).sort((a, b) => new Date(b.foundAt) - new Date(a.foundAt));
  const level = accessLevel(user);
  // Lifetime money summary for this vehicle (since it was bought)
  const money = vehicleRow(vehicle, bookings, expenses, events, new Date(vehicle.purchaseDate || 0), new Date());
  const recentExpenses = expenses.filter((e) => e.vehicleId === vehicle.id).sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5);

  // Lifecycle buttons: either open the handover wizard or change status directly
  const run = (action) => {
    if (action.handover) return navigate(`/handover/${vehicle.id}/${action.handover}`);
    const reserving = action.to === "reserved";
    if (reserving && !customer.trim()) return;
    actions.changeStatus(vehicle, action, user, reserving ? customer : null);
    setCustomer("");
  };

  // Key facts shown in the info grid
  const facts = {
    Category: vehicle.category,
    ...(vehicle.price && { "Rent per day": inr(vehicle.price) }),
    ...(vehicle.jobNo && { "Job / RO no.": vehicle.jobNo, Phone: vehicle.phone || "—", "Comes in by": vehicle.mode === "pickup" ? `Home / office pickup · ${vehicle.address || ""}` : "Drop-off at station" }),
    ...(vehicle.customer && { [scenario.id === "hotel" ? "Booked for" : "Customer"]: vehicle.customer }),
    ...(vehicle.dueAt && { "Due back": `${date(vehicle.dueAt)}, ${time(vehicle.dueAt)}` }),
    ...vehicle.info,
  };

  return (
    <>
      <Link to="/vehicles" className="back"><ArrowLeft size={16} /> {scenario.vehiclesLabel}</Link>

      <motion.section className="card detail-head" {...fadeUp}>
        <VehicleImage vehicle={vehicle} className="detail-img" />
        <div className="detail-info">
          <span className="eyebrow">{scenario.vehiclesLabel}</span>
          <h1>{vehicle.model}</h1>
          <div className="row gap"><Plate reg={vehicle.reg} /><StatusBadge vehicle={vehicle} /></div>

          <dl className="facts">
            {Object.entries(facts).map(([k, v]) => (
              <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
            ))}
          </dl>

          <div className="row gap wrap">
            {actionsFor(vehicle, scenario, user).some((a) => a.to === "reserved") && (
              <label className="search"><input placeholder={scenario.id === "hotel" ? "Guest name / room" : "Customer name"} value={customer} onChange={(e) => setCustomer(e.target.value)} /></label>
            )}
            {actionsFor(vehicle, scenario, user).map((a, i) => (
              <button key={a.label} className={`btn ${i === 0 ? "primary" : "ghost"}`} onClick={() => run(a)}>{a.label}</button>
            ))}
            {vehicle.status === "review" && <Link className="btn primary" to="/damage">Open damage review</Link>}
            {level !== "staff" && scenario.id !== "service" && <Link className="btn ghost" to={`/vehicles/${vehicle.id}/edit`}><Pencil size={14} /> Edit</Link>}
          </div>
        </div>
      </motion.section>

      {scenario.id === "service" && <ServicePanel visit={vehicle} events={events} user={user} />}

      {level !== "staff" && scenario.id !== "service" && (
        <section className="card money">
          <div className="row-between wrap"><h2>Money</h2><span className="muted small">since purchase · {date(vehicle.purchaseDate)}</span></div>
          <dl className="facts money-facts">
            {level === "owner" && <div><dt>Purchase cost</dt><dd>{inr(money.investment)}</dd></div>}
            <div><dt>Earned</dt><dd>{inr(money.revenue + money.recovered)}</dd></div>
            <div><dt>Spent</dt><dd>{inr(money.cost)}</dd></div>
            {level === "owner" && <div><dt>Paid back</dt><dd>{Math.round(money.payback)}%</dd></div>}
          </dl>
          {level === "owner" && <div className="spend-bar big"><span style={{ width: Math.max(0, Math.min(100, money.payback)) + "%" }} /></div>}
          <p className="eyebrow">Recent expenses</p>
          {recentExpenses.map((e) => <p key={e.id} className="report-line"><span>{e.type}</span><span className="muted small">{date(e.date)}</span><b className="mono">{inr(e.amount)}</b></p>)}
          <ExpenseForm vehicle={vehicle} user={user} />
        </section>
      )}

      <section className="card">
        <div className="row-between wrap">
          <h2>Damage</h2>
          {level !== "staff" && !recording && <button className="btn ghost sm" onClick={() => setRecording(true)}><Plus size={14} /> Record damage</button>}
        </div>
        {recording && (
          <DamageForm vehicle={vehicle} showMoney saveLabel="Record damage" onCancel={() => setRecording(false)}
            onSave={(f) => { navigate(`/damage/${actions.addDamage({ ...f, vehicleId: vehicle.id, customer: vehicle.customer || null }, user)}`); }} />
        )}
        <div className="vehicle-damage">
          <DamageMap vehicle={vehicle} damages={vehicleDamage} />
          <div>
            <p className="eyebrow">On the vehicle now ({vehicleDamage.filter(onVehicle).length})</p>
            {vehicleDamage.filter(onVehicle).length === 0 && <p className="muted small">No known damage. Clean record.</p>}
            <div className="damage-list">{vehicleDamage.filter(onVehicle).map((d) => <DamageRow key={d.id} d={d} showMoney={level !== "staff"} />)}</div>
            {vehicleDamage.some((d) => !onVehicle(d)) && (
              <details className="past-damage"><summary className="small">History: {vehicleDamage.filter((d) => !onVehicle(d)).length} repaired / closed</summary>
                <div className="damage-list">{vehicleDamage.filter((d) => !onVehicle(d)).map((d) => <DamageRow key={d.id} d={d} showMoney={level !== "staff"} />)}</div>
              </details>
            )}
          </div>
        </div>
      </section>

      <section className="card">
        <h2>Activity & evidence</h2>
        <p className="muted small">Every entry is sealed and cannot be edited.</p>
        <Timeline events={history} />
      </section>
    </>
  );
}

// Service station: where the visit is + every inspection report (send to customer when required)
function ServicePanel({ visit, events, user }) {
  const { state } = useStoreSvc();
  const settings = settingsOf(state);
  const done = stagesOf(visit).filter((s) => visit.reports?.[s]);
  return (
    <section className="card">
      <div className="row-between wrap"><h2>Service visit</h2><Link className="btn ghost sm" to={`/visit/${visit.id}/report`}>Full visit report (complaint proof)</Link></div>
      <StageTracker visit={visit} events={events} />
      {done.length === 0 && <p className="muted small">No inspection sealed yet.</p>}
      {done.map((s) => (
        <div key={s} className="report-row"><span><b>{STAGES[s].label}</b></span><ReportActions visit={visit} stage={s} user={user} settings={settings} /></div>
      ))}
    </section>
  );
}
