// =========================================================
// ONE DAMAGE CASE — everything needed to decide fairly:
//   before (pickup) vs after (return) evidence, damage map, who / when / which customer,
//   manager decision (charge, no charge, repair, reject, dispute, refund, repaired), edit, history,
//   and the customer damage report.
// =========================================================
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, FileText, Pencil, History } from "lucide-react";
import { useScenario, useStore } from "../logic/store.jsx";
import { isManager } from "../logic/lifecycle.js";
import { onVehicle } from "../logic/damage.js";
import { inr, date, time } from "../logic/format.js";
import { DamageBadge, SeverityBadge, DamageForm, Evidence, AiTag, DamageRow } from "../components/damage.jsx";
import DamageMap from "../components/DamageMap.jsx";
import { Plate } from "../components/ui.jsx";

// The pickup and return handovers that frame this damage
export function evidenceFor(d, events) {
  const mine = events.filter((e) => e.vehicleId === d.vehicleId).sort((a, b) => new Date(a.at) - new Date(b.at));
  const after = mine.find((e) => e.id === d.eventId) || mine.filter((e) => e.title.includes("handover sealed") && new Date(e.at) <= new Date(d.foundAt)).pop();
  const before = mine.find((e) => e.id === d.pickupEventId) || mine.filter((e) => e.title.startsWith("Pickup handover") && new Date(e.at) < new Date(after?.at || d.foundAt)).pop();
  return { before, after };
}

export default function DamageCase() {
  const { id } = useParams();
  const { scenario, user, vehicles, damages, events } = useScenario();
  const { actions } = useStore();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const d = damages.find((x) => x.id === id);
  if (!d) return <p className="empty">Damage record not found. <Link to="/damage">Back to Damage</Link></p>;

  const v = vehicles.find((x) => x.id === d.vehicleId);
  const { before, after } = evidenceFor(d, events);
  const siblings = damages.filter((x) => x.id !== d.id && ((d.eventId && x.eventId === d.eventId) || (x.vehicleId === d.vehicleId && x.status === "open")));
  const manager = isManager(user);
  const nextOpen = damages.find((x) => x.status === "open" && x.id !== d.id && x.vehicleId === d.vehicleId) || damages.find((x) => x.status === "open" && x.id !== d.id);

  const facts = {
    Found: `${date(d.foundAt)} · ${time(d.foundAt)}`,
    "Found by": d.foundBy,
    ...(d.handoverType && { "At": d.handoverType === "pickup" ? "Hand over (before customer)" : "Receive (vehicle back)" }),
    [scenario.id === "hotel" ? "Guest / chauffeur" : "Customer"]: d.customer || "— (not during a trip)",
    ...(d.pickupBy && { "Pickup checked by": d.pickupBy }),
    ...(d.angle && { "Seen on": d.angle + (d.timestamp != null ? ` at ${d.timestamp}s` : "") }),
    "Repair estimate": inr(d.estimate || 0),
    ...(d.charge ? { Charged: inr(d.charge) } : {}),
    ...(d.repairCost ? { "Actual repair cost": inr(d.repairCost) } : {}),
  };

  return (
    <div className="case">
      <Link to="/damage" className="back"><ArrowLeft size={16} /> Damage</Link>
      <div className="page-head">
        <div>
          <p className="eyebrow">{v?.model} · <span className="mono">{v?.reg}</span></p>
          <h1>{d.type} · {d.part}</h1>
          <div className="row gap wrap"><DamageBadge status={d.status} /><SeverityBadge severity={d.severity} /><AiTag d={d} /></div>
        </div>
        <div className="row gap wrap">
          {manager && !editing && <button className="btn ghost" onClick={() => setEditing(true)}><Pencil size={14} /> Edit details</button>}
          <Link className="btn ghost" to={`/damage/${d.id}/report`}><FileText size={14} /> Customer report</Link>
        </div>
      </div>

      {editing && (
        <section className="card">
          <h2>Edit damage details</h2>
          <DamageForm vehicle={v} initial={d} showMoney saveLabel="Save changes" onCancel={() => setEditing(false)}
            onSave={(f) => { actions.updateDamage(d, { part: f.part, type: f.type, severity: f.severity, estimate: f.estimate, note: f.note }, user); setEditing(false); }} />
        </section>
      )}

      <section className="card">
        <div className="row-between wrap"><h2>Evidence · before vs after</h2><span className="muted small">Both records are sealed and cannot be edited</span></div>
        <div className="evidence-grid">
          <Evidence title="Before · pickup" event={before} vehicle={v} />
          <Evidence title={`After · ${d.handoverType === "pickup" ? "pickup check" : "return"}`} event={after} vehicle={v} seekTo={d.timestamp} />
          {d.frame && <Evidence title="AI frame of this damage" event={after} vehicle={v} frame={d.frame} />}
        </div>
        {d.note && <p className="note-box"><b>Note:</b> {d.note}</p>}
      </section>

      <div className="case-grid">
        <section className="card">
          <h2>Details</h2>
          <dl className="facts">{Object.entries(facts).map(([k, val]) => <div key={k}><dt>{k}</dt><dd>{val}</dd></div>)}</dl>
          <DamageMap vehicle={v} damages={damages.filter((x) => x.vehicleId === d.vehicleId)} highlight={d} />
          <p className="muted small">{damages.filter((x) => x.vehicleId === d.vehicleId && onVehicle(x) && x.id !== d.id).length} other known damage(s) on this vehicle.{" "}
            <Link to={`/vehicles/${d.vehicleId}`}>Vehicle record →</Link></p>
        </section>

        <section className="card decide">
          <h2>Decision</h2>
          {manager ? <DecisionPanel d={d} user={user} actions={actions} onDone={() => nextOpen && navigate(`/damage/${nextOpen.id}`)} nextOpen={nextOpen} />
            : <p className="muted">Managers decide on damage. You can see the status and history here.</p>}
          {siblings.length > 0 && (
            <>
              <p className="eyebrow" style={{ marginTop: 18 }}>Also on this handover / vehicle</p>
              <div className="damage-list">{siblings.map((x) => <DamageRow key={x.id} d={x} />)}</div>
            </>
          )}
        </section>
      </div>

      <section className="card">
        <h2><History size={18} /> History</h2>
        <ol className="history">
          {[...(d.history || [])].reverse().map((h, i) => (
            <li key={i}><b>{h.action}</b>{h.note ? <span> — {h.note}</span> : null}<span className="muted small"> · {date(h.at)} {time(h.at)} · {h.by}</span></li>
          ))}
        </ol>
      </section>
    </div>
  );
}

function DecisionPanel({ d, user, actions, onDone, nextOpen }) {
  const [amount, setAmount] = useState(d.charge || d.estimate || 0);
  const [note, setNote] = useState("");
  const [cost, setCost] = useState(d.estimate || 0);
  const decide = (outcome) => { actions.decideDamage(d, outcome, { amount: Number(amount), note }, user); setNote(""); };
  const Note = <label className="field"><span>Note (reason, what the customer said…)</span><textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} /></label>;
  const Amount = <label className="amount">₹ <input type="number" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} /></label>;
  const Repaired = (
    <div className="row gap wrap">
      <label className="amount">Actual cost ₹ <input type="number" min="0" value={cost} onChange={(e) => setCost(e.target.value)} /></label>
      <button className="btn ghost" onClick={() => actions.markDamageRepaired(d, Number(cost), user)}>Mark repaired</button>
    </div>
  );

  // Service station: new damage found while the car was in our care
  if (d.blame && d.status === "open") return (
    <div className="decide-body">
      <p className="muted small">Found at <b>{d.stage}</b> — likely happened <b>{d.blame.toLowerCase()}</b>{d.pickupBy ? ` (car was with ${d.pickupBy})` : ""}. Compare with the previous inspection photos before deciding.</p>
      {Note}
      <div className="row gap wrap">
        <button className="btn primary" onClick={() => decide("repair")}>Our responsibility · repair</button>
        <button className="btn ghost" onClick={() => decide("waive")}>Was already there (missed earlier)</button>
        <button className="btn ghost danger-text" onClick={() => decide("reject")}>Not real damage</button>
      </div>
      <p className="muted small">The car is released to the next step once every new mark is decided.</p>
    </div>
  );
  if (d.status === "noted") return (
    <div className="decide-body"><p className="muted">Pre-existing: this mark was on the car when we received it ({d.stage}). It protects the station against a later claim — no decision needed.</p></div>
  );
  if (d.status === "open") return (
    <div className="decide-body">
      <p className="muted small">Check the before / after evidence first. {d.customer ? `Charge goes to ${d.customer}.` : "No customer linked — charging is not possible."}</p>
      {Note}
      <div className="row gap wrap">
        {d.customer && <>{Amount}<button className="btn primary" onClick={() => decide("charge")}>Charge {inr(amount)}</button></>}
        <button className="btn ghost" onClick={() => decide("waive")}>No charge</button>
        <button className="btn ghost" onClick={() => decide("repair")}>Send to repair</button>
        <button className="btn ghost danger-text" onClick={() => decide("reject")}>Not real damage</button>
      </div>
    </div>
  );
  if (d.status === "charged") return (
    <div className="decide-body">
      <p>Charged <b>{inr(d.charge)}</b> to {d.customer}.</p>
      {Note}
      <div className="row gap wrap">
        <button className="btn ghost" onClick={() => actions.disputeDamage(d, note, user)}>Customer disputes</button>
        <button className="btn ghost" onClick={() => decide("repair")}>Send to repair</button>
      </div>
      {Repaired}
    </div>
  );
  if (d.status === "disputed") return (
    <div className="decide-body">
      <p>{d.customer} disputes the charge of <b>{inr(d.charge)}</b>. Compare the pickup and return evidence.</p>
      {Note}
      <div className="row gap wrap">
        {Amount}<button className="btn primary" onClick={() => decide("uphold")}>Uphold {inr(amount)}</button>
        <button className="btn ghost" onClick={() => decide("refund")}>Accept dispute · refund</button>
      </div>
    </div>
  );
  if (d.status === "repair" || d.status === "waived") return (
    <div className="decide-body">
      <p className="muted small">{d.status === "repair" ? "In the workshop. Enter the actual cost when it is fixed — it is added to the vehicle's expenses." : "Closed without charge. The damage is still on the vehicle until repaired."}</p>
      {d.status === "waived" && <button className="btn ghost" onClick={() => decide("repair")}>Send to repair</button>}
      {Repaired}
    </div>
  );
  return (
    <div className="decide-body">
      <p className="muted">This case is closed ({d.status === "repaired" ? "repaired" : "rejected"}).</p>
      {nextOpen && <button className="btn primary" onClick={onDone}>Next damage to review →</button>}
    </div>
  );
}
