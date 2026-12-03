// One damage case   (Flutter: damage_case_screen.dart)
// Everyone sees: evidence, details, map, history. Staff never see money.
// Managers / owners decide (same rules as the web, actions in src/logic/store.jsx):
//   open     → Charge customer · No charge · Send to repair · Not real damage
//   charged  → Customer disputes
//   disputed → Uphold (amount) · Refund
//   repair   → Mark repaired (actual cost → vehicle expenses)
import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Video, Sparkles, Check, X, Wrench, Ban, MessageSquareWarning, FileText } from "lucide-react";
import { useScenario, useStore } from "../logic/store.jsx";
import { accessLevel } from "../logic/lifecycle.js";
import { mediaUrl } from "../logic/api.js";
import { inr, date, time } from "../logic/format.js";
import { DamageBadge } from "../components/damage.jsx";
import DamageMap from "../components/DamageMap.jsx";
import { AppBar, Sheet } from "./parts.jsx";

export default function MCase() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, vehicles, damages } = useScenario();
  const { actions } = useStore();
  const [sheet, setSheet] = useState(null); // { outcome, title, amount?, note }
  const d = damages.find((x) => x.id === id);
  if (!d) return <div className="m-page"><AppBar title="Not found" back /></div>;
  const v = vehicles.find((x) => x.id === d.vehicleId);
  const boss = accessLevel(user) !== "staff";

  const open = (outcome, title, amount) => setSheet({ outcome, title, amount, note: "" });
  const confirm = () => {
    const amt = Number(sheet.amount) || 0;
    if (sheet.outcome === "dispute") actions.disputeDamage(d, sheet.note, user);
    else if (sheet.outcome === "repaired") actions.markDamageRepaired(d, amt, user);
    else actions.decideDamage(d, sheet.outcome, { amount: amt, note: sheet.note }, user);
    setSheet(null);
  };

  const buttons = d.blame && d.status === "open" ? [
      ["repair", "Our responsibility · repair", Wrench, "primary"],
      ["waive", "Was already there (missed earlier)", X, "ghost"],
      ["reject", "Not real damage", Ban, "ghost danger"],
    ] : {
    open: [
      ["charge", "Charge customer", Check, "primary", d.estimate],
      ["repair", "Send to repair", Wrench, "ghost"],
      ["waive", "No charge", X, "ghost"],
      ["reject", "Not real damage", Ban, "ghost danger"],
    ],
    charged: [["dispute", "Customer disputes", MessageSquareWarning, "ghost"]],
    disputed: [["uphold", "Uphold charge", Check, "primary", d.charge], ["refund", "Refund customer", X, "ghost danger"]],
    repair: [["repaired", "Mark repaired", Wrench, "primary", d.estimate]],
  }[d.status] || [];

  return (
    <div className="m-page">
      <AppBar title={`${d.type} · ${d.part}`} sub={`${v?.model} · ${v?.reg}`} back />
      <div className="m-body">
        <div className="m-card m-evidence">
          {d.frame ? <img src={mediaUrl(d.frame)} alt="AI frame" /> : v?.image ? <img src={`/vehicles/${v.image}.jpg`} alt="" /> : <span className="m-frame big"><Sparkles size={28} /></span>}
          <div className="m-ev-row">
            <DamageBadge status={d.status} />
            {d.source === "ai" && <span className="m-tag navy">AI {Math.round((d.confidence || 0) * 100)}%</span>}
            {d.video && <a className="m-link" href={`${mediaUrl(d.video)}${d.timestamp != null ? `#t=${d.timestamp}` : ""}`} target="_blank" rel="noreferrer"><Video size={14} /> Video{d.timestamp != null ? ` at ${d.timestamp}s` : ""}</a>}
          </div>
          {!d.frame && <small className="muted">Vehicle photo · no AI frame stored for this case</small>}
        </div>

        <div className="m-card m-facts">
          <div><span>Severity</span><b>{d.severity}</b></div>
          <div><span>Found</span><b>{d.handoverType === "pickup" ? "At hand over" : d.handoverType === "return" ? "At receive" : "Recorded"} · {date(d.foundAt)}</b></div>
          <div><span>Found by</span><b>{d.foundBy || "—"}</b></div>
          {d.pickupBy && <div><span>Handed over by</span><b>{d.pickupBy}</b></div>}
          <div><span>Customer</span><b>{d.customer || "—"}</b></div>
          {boss && d.status !== "noted" && <div><span>Estimate</span><b>{inr(d.estimate || 0)}</b></div>}
          {boss && d.charge > 0 && <div><span>Charged</span><b className="green">{inr(d.charge)}</b></div>}
          {boss && d.repairCost > 0 && <div><span>Repair cost</span><b>{inr(d.repairCost)}</b></div>}
          {d.note && <div><span>Note</span><b>{d.note}</b></div>}
        </div>

        <div className="m-card"><DamageMap vehicle={v} damages={damages.filter((x) => x.vehicleId === d.vehicleId)} highlight={d} compact /></div>

        {boss && buttons.length > 0 && (
          <>
            <h3 className="m-h">Your decision</h3>
            {buttons.map(([outcome, label, Icon, cls, amount]) => (
              <button key={outcome} className={`m-btn ${cls}`} onClick={() => open(outcome, label, amount)}><Icon size={18} /> {label}</button>
            ))}
          </>
        )}
        {d.blame && <p className="m-hint">Found at {d.stage} — likely happened <b>{d.blame.toLowerCase()}</b>{d.pickupBy ? ` (car was with ${d.pickupBy})` : ""}. The car is held until decided.</p>}
        {d.status === "noted" && <p className="m-hint">Pre-existing: on the car when we received it. Protects the station against a later claim.</p>}
        {!boss && d.status === "open" && <p className="m-hint">Your manager will decide on this damage.</p>}
        {boss && (
          <button className="m-btn ghost" onClick={() => navigate(`/damage/${d.id}/report`)}><FileText size={18} /> Customer damage report</button>
        )}

        <h3 className="m-h">History</h3>
        <div className="m-card">
          {(d.history || []).slice().reverse().map((h, i) => (
            <div key={i} className="m-line"><span className="m-dot" /><span className="m-grow"><b>{h.action}</b><small>{h.by} · {date(h.at)} {time(h.at)}{h.note ? ` · ${h.note}` : ""}</small></span></div>
          ))}
        </div>
      </div>

      {sheet && (
        <Sheet title={sheet.title} onClose={() => setSheet(null)}>
          {sheet.amount !== undefined && (
            <label className="m-field"><span>{sheet.outcome === "repaired" ? "Actual repair cost (₹)" : "Amount to charge (₹)"}</span>
              <input inputMode="numeric" value={sheet.amount} onChange={(e) => setSheet({ ...sheet, amount: e.target.value.replace(/\D/g, "") })} />
              {sheet.outcome === "repaired" && <small className="muted">Added to this vehicle's expenses, so reports stay correct.</small>}
            </label>
          )}
          {sheet.outcome !== "repaired" && (
            <label className="m-field"><span>Note {sheet.outcome === "dispute" ? "(what the customer says)" : "(optional)"}</span>
              <input value={sheet.note} onChange={(e) => setSheet({ ...sheet, note: e.target.value })} placeholder="Reason" /></label>
          )}
          <button className="m-btn primary" disabled={sheet.outcome === "dispute" && !sheet.note.trim()} onClick={confirm}>Confirm</button>
        </Sheet>
      )}
    </div>
  );
}
