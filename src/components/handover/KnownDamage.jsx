// Shown at the start of every handover: damage already on record for this vehicle,
// plus a way to add damage the camera / AI might miss.
// Pickup: anything noted here is recorded BEFORE the customer takes the vehicle (protects them and staff).
import { useState } from "react";
import { Plus, X } from "lucide-react";
import DamageMap from "../DamageMap.jsx";
import { DamageForm } from "../damage.jsx";
import { date } from "../../logic/format.js";

export default function KnownDamage({ vehicle, known, manual, setManual, type }) {
  const [adding, setAdding] = useState(false);
  return (
    <div className="known-damage">
      <div className="known-head">
        <DamageMap vehicle={vehicle} damages={[...known, ...manual.map((m) => ({ ...m, status: "open" }))]} compact />
        <div>
          <p className="eyebrow">Already on record ({known.length})</p>
          {known.length === 0 && <p className="muted small">No known damage on this vehicle.</p>}
          <ul className="known-list">
            {known.map((d) => <li key={d.id} className="small"><b>{d.type} · {d.part}</b> <span className="muted">({d.severity}, {date(d.foundAt)})</span></li>)}
          </ul>
          <p className="muted small">
            {type === "pickup"
              ? "Walk around and compare. Record anything NOT on this list now — then the customer is not blamed for it later."
              : "These are not new. The AI check will flag anything else; you can also add damage it missed."}
          </p>
          {manual.map((m, i) => (
            <p key={i} className="small manual-item">
              <b>{m.type} · {m.part}</b> ({m.severity}) — added by you
              <button className="icon-btn" title="Remove" onClick={() => setManual(manual.filter((_, j) => j !== i))}><X size={14} /></button>
            </p>
          ))}
          {!adding && <button className="btn ghost sm" onClick={() => setAdding(true)}><Plus size={14} /> {type === "pickup" ? "Record damage before handover" : "Add damage manually"}</button>}
        </div>
      </div>
      {adding && (
        <DamageForm vehicle={vehicle} saveLabel="Add" onCancel={() => setAdding(false)}
          onSave={(f) => { setManual([...manual, { ...f, source: "manual", angle: "Staff check", confidence: null }]); setAdding(false); }} />
      )}
    </div>
  );
}
