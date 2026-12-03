// Small damage building blocks: status badge, list row, add/edit form, evidence viewer.
import { useState } from "react";
import { Link } from "react-router-dom";
import { Sparkles, UserRound, Video, ImageOff } from "lucide-react";
import { DAMAGE_STATUS, DAMAGE_TYPES, SEVERITIES, ESTIMATE, partsFor } from "../logic/damage.js";
import { mediaUrl } from "../logic/api.js";
import { inr, date, time } from "../logic/format.js";

export const DamageBadge = ({ status }) => (
  <span className={`badge tone-${DAMAGE_STATUS[status]?.tone || "grey"}`}><span className="dot" /> {DAMAGE_STATUS[status]?.label || status}</span>
);

export const SeverityBadge = ({ severity }) => (
  <span className={`badge tone-${severity === "Minor" ? "amber" : "red"}`}>{severity}</span>
);

// One line in a damage list. showVehicle = include model / reg (lists across the fleet)
export function DamageRow({ d, vehicle, showVehicle, showMoney = true }) {
  return (
    <Link to={`/damage/${d.id}`} className="damage-row">
      <div>
        <strong>{d.type} · {d.part}</strong>
        <span className="small muted">
          {showVehicle && vehicle ? `${vehicle.model} · ${vehicle.reg} · ` : ""}
          {date(d.foundAt)}{d.customer ? ` · ${d.customer}` : ""}
        </span>
      </div>
      <div className="damage-row-right">
        <SeverityBadge severity={d.severity} />
        <DamageBadge status={d.status} />
        {showMoney && <b className="mono small">{d.charge ? inr(d.charge) : inr(d.estimate || 0)}</b>}
      </div>
    </Link>
  );
}

// Add or edit damage. showMoney = managers can set the repair estimate.
export function DamageForm({ vehicle, initial = {}, onSave, onCancel, saveLabel = "Save", showMoney }) {
  const parts = partsFor(vehicle);
  const [f, setF] = useState({ part: parts[0], type: "Scratch", severity: "Minor", note: "", ...initial });
  const [estimateTouched, setEstimateTouched] = useState(!!initial.estimate);
  const set = (k) => (e) => {
    const value = e.target.value;
    setF((x) => ({ ...x, [k]: value, ...(k === "severity" && !estimateTouched && { estimate: ESTIMATE[value] }) }));
  };
  return (
    <form className="damage-form" onSubmit={(e) => { e.preventDefault(); onSave({ ...f, estimate: Number(f.estimate ?? ESTIMATE[f.severity]) }); }}>
      <label className="field"><span>Part</span>
        <select value={f.part} onChange={set("part")}>{[...new Set([f.part, ...parts])].map((p) => <option key={p}>{p}</option>)}</select></label>
      <label className="field"><span>Type</span>
        <select value={f.type} onChange={set("type")}>{[...new Set([f.type, ...DAMAGE_TYPES])].map((p) => <option key={p}>{p}</option>)}</select></label>
      <label className="field"><span>Severity</span>
        <select value={f.severity} onChange={set("severity")}>{SEVERITIES.map((p) => <option key={p}>{p}</option>)}</select></label>
      {showMoney && (
        <label className="field"><span>Repair estimate ₹</span>
          <input type="number" min="0" value={f.estimate ?? ESTIMATE[f.severity]} onChange={(e) => { setEstimateTouched(true); set("estimate")(e); }} /></label>
      )}
      <label className="field wide"><span>Note</span>
        <input value={f.note || ""} placeholder="Where exactly, size, anything the next person should know" onChange={set("note")} /></label>
      <div className="row gap wide">
        <button className="btn primary sm" type="submit">{saveLabel}</button>
        {onCancel && <button className="btn ghost sm" type="button" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  );
}

// Video (or photo) evidence of one handover. Falls back to the vehicle photo for demo records.
export function Evidence({ title, event, vehicle, seekTo, frame }) {
  const video = event?.details?.video;
  return (
    <div className="evidence">
      <p className="eyebrow">{title}</p>
      {frame ? (
        <img src={mediaUrl(frame)} alt="AI frame" />
      ) : video ? (
        <video controls preload="metadata" src={mediaUrl(video) + (seekTo != null ? `#t=${seekTo}` : "")} />
      ) : (
        <div className="evidence-empty">
          {vehicle?.image ? <img src={`/vehicles/${vehicle.image}.jpg`} alt="" /> : <ImageOff size={28} />}
          <span className="small">{event ? "Demo record · no video stored" : "No handover on record"}</span>
        </div>
      )}
      {event && (
        <p className="small muted">
          {video ? <Video size={12} /> : null} {date(event.at)} · {time(event.at)} · <UserRound size={12} /> {event.by}
          {event.details?.signedBy ? ` · signed by ${event.details.signedBy}` : ""} · seal <span className="mono">{event.seal}</span>
        </p>
      )}
    </div>
  );
}

export const AiTag = ({ d }) =>
  d.source === "manual" ? <span className="tag-manual">Added by staff</span> : <span className="tag-sim"><Sparkles size={12} /> AI detected{d.confidence ? ` · ${Math.round(d.confidence * 100)}%` : ""}</span>;
