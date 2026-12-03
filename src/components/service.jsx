// Service station building blocks (web): capture, customer confirmation, report sending, stage tracker, insights.
import { useState } from "react";
import { Link } from "react-router-dom";
import { Camera, Video, Cctv, Smartphone, Check, Loader2, Send, MessageCircle, FileText, Lock } from "lucide-react";
import { STAGES, stagesOf, CAPTURE, CONFIRM, CHANNEL, whatsappUrl, reportUrl } from "../logic/service.js";
import { useStore } from "../logic/store.jsx";
import { date, time, inr, pct } from "../logic/format.js";

const DEMO_OTP = "4821";

// ---------- Capture: dock cameras (automatic) or phone / tab (photos and/or video) ----------
export function ServiceCapture({ vehicle, stage, settings, method, setMethod, photos, setPhotos, video, setVideo }) {
  const [busy, setBusy] = useState(false);
  const sample = vehicle.image ? `/vehicles/${vehicle.image}.jpg` : null;
  // Demo: the dock cameras are simulated with the vehicle photo. Real cameras: see docs (DOCK_CAMERAS).
  const fromDock = () => {
    setBusy(true);
    setTimeout(() => {
      setPhotos(Object.fromEntries(settings.cameras.map((c) => [c, { url: sample, sample: true, camera: true }])));
      setBusy(false);
    }, 1200);
  };
  const add = (files) => {
    const next = { ...photos };
    [...files].forEach((f, i) => { next[`Photo ${Object.keys(next).length + 1 + i}`] = { file: f, url: URL.createObjectURL(f) }; });
    setPhotos(next);
  };
  const count = Object.keys(photos).length;
  return (
    <>
      <div className="seg-choice">
        {Object.entries(CAPTURE).map(([k, label]) => (
          <button key={k} className={method === k ? "on" : ""} onClick={() => { setMethod(k); setPhotos({}); setVideo(null); }}>
            {k === "dock" ? <Cctv size={18} /> : <Smartphone size={18} />} {label}
          </button>
        ))}
      </div>
      {method === "dock" ? (
        <div className="dock-box">
          <p className="muted">{settings.cameras.length} cameras at the dock capture every side of the car.{STAGES[stage].where === "customer" && " (Usually not available at the customer's location.)"}</p>
          <button className="btn primary" disabled={busy} onClick={fromDock}>
            {busy ? <><Loader2 className="spin" size={16} /> Capturing from dock cameras…</> : <><Cctv size={16} /> {count ? "Capture again" : "Capture from dock cameras"}</>}
          </button>
        </div>
      ) : (
        <div className="row gap wrap" style={{ margin: "12px 0" }}>
          <label className="btn ghost"><Camera size={16} /> Add photos<input type="file" accept="image/*" capture="environment" multiple hidden onChange={(e) => add(e.target.files)} /></label>
          <label className={`btn ${video ? "primary" : "ghost"}`}><Video size={16} /> {video ? `Video ✓ ${(video.size / 1048576).toFixed(1)} MB` : "Record video"}
            <input type="file" accept="video/*" capture="environment" hidden onChange={(e) => e.target.files[0] && setVideo(e.target.files[0])} /></label>
          {sample && !count && <button className="btn ghost sm" onClick={() => setPhotos({ "Photo 1": { url: sample, sample: true }, "Photo 2": { url: sample, sample: true } })}>Use sample photos (demo)</button>}
        </div>
      )}
      <p className="small muted">Photos, video or both — at least one is needed. {count > 0 && <b>{count} photo(s){video ? " + video" : ""}</b>}</p>
      {count > 0 && (
        <div className="angle-grid">
          {Object.entries(photos).map(([k, p]) => (
            <div key={k} className="angle done">{p.url ? <img src={p.url} alt={k} /> : <Camera size={20} />}{p.sample && <span className="sample-tag">{p.camera ? "CAM" : "SAMPLE"}</span>}<span className="angle-label"><Check size={12} /> {k}</span></div>
          ))}
        </div>
      )}
    </>
  );
}

// ---------- Customer confirmation (optional): OTP, WhatsApp proof or none ----------
export function ServiceConfirm({ vehicle, stage, settings, summary, onSeal }) {
  const [how, setHow] = useState(settings.confirm[stage] || "none");
  const [otp, setOtp] = useState("");
  const ok = how !== "otp" || otp === DEMO_OTP;
  return (
    <div className="signoff">
      <dl className="facts">{Object.entries(summary).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      <p className="small muted">Customer confirmation (optional)</p>
      <div className="seg-choice">
        {Object.entries(CONFIRM).map(([k, label]) => <button key={k} className={how === k ? "on" : ""} onClick={() => setHow(k)}>{label}</button>)}
      </div>
      {how === "otp" && (
        <label className="field"><span>OTP sent to {vehicle.customer} ({vehicle.phone}) <em className="muted">(demo OTP: {DEMO_OTP})</em></span>
          <input className="mono" maxLength={4} value={otp} onChange={(e) => setOtp(e.target.value)} /></label>
      )}
      {how === "whatsapp" && <p className="muted small">The photos / report go to {vehicle.customer} on WhatsApp ({vehicle.phone}) — that is the customer's proof.</p>}
      <button className="btn primary lg" disabled={!ok} onClick={() => onSeal(how)}><Lock size={16} /> Seal {STAGES[stage].label.toLowerCase()}</button>
      <p className="muted small">Once sealed, this record cannot be edited.</p>
    </div>
  );
}

// ---------- Send report: manual (button) or already sent automatically ----------
export function ReportActions({ visit, stage, user, settings, compact }) {
  const { actions } = useStore();
  const r = visit.reports?.[stage];
  if (!r) return null;
  const send = () => {
    if (settings.channel === "whatsapp") window.open(whatsappUrl(visit, stage), "_blank");
    actions.sendReport(visit, stage, user, settings.channel);
  };
  return (
    <span className="row gap wrap report-actions">
      <Link className="btn ghost sm" to={`/visit/${visit.id}/report?stage=${stage}`}><FileText size={14} /> {compact ? "" : "Report"}</Link>
      {r.status === "sent"
        ? <span className="badge tone-green"><Check size={12} /> Sent {r.by === "auto" ? "automatically" : `by ${r.by}`} · {CHANNEL[r.channel] || r.channel}</span>
        : <button className="btn primary sm" onClick={send}>{settings.channel === "whatsapp" ? <MessageCircle size={14} /> : <Send size={14} />} Send to customer</button>}
      {!compact && settings.channel !== "whatsapp" && <button className="btn ghost sm" onClick={() => navigator.clipboard?.writeText(reportUrl(visit, stage))}>Copy link</button>}
    </span>
  );
}

// ---------- Where the visit is: stage tracker ----------
export function StageTracker({ visit, events }) {
  const done = new Set(events.filter((e) => e.vehicleId === visit.id && e.details?.stage).map((e) => e.details.stage));
  return (
    <ol className="stage-track">
      {stagesOf(visit).map((s) => (
        <li key={s} className={done.has(s) ? "done" : STAGES[s].from === visit.status ? "on" : ""}>
          <b>{done.has(s) ? <Check size={12} /> : STAGES[s].where === "dock" ? <Cctv size={12} /> : <Smartphone size={12} />}</b>{STAGES[s].short}
        </li>
      ))}
    </ol>
  );
}

// ---------- Numbers for owner / manager dashboards and the Reports page ----------
export function serviceStats(visits, events, damages, days = 30) {
  const from = Date.now() - days * 86400000;
  const inRange = (d) => new Date(d).getTime() >= from;
  const vs = visits.filter((v) => inRange(v.openedAt || 0));
  const ids = new Set(vs.map((v) => v.id));
  const insp = events.filter((e) => e.details?.stage && inRange(e.at));
  const dm = damages.filter((d) => ids.has(d.vehicleId));
  const pre = dm.filter((d) => d.status === "noted");
  const ours = dm.filter((d) => d.blame && d.status !== "rejected" && d.status !== "waived");
  const claims = dm.filter((d) => d.complaint);
  const group = (list, fn) => Object.entries(list.reduce((g, x) => { const k = fn(x) || "—"; g[k] = (g[k] || 0) + 1; return g; }, {})).sort((a, b) => b[1] - a[1]);
  const reports = vs.flatMap((v) => Object.values(v.reports || {}));
  return {
    visits: vs.length, pickupVisits: vs.filter((v) => v.mode === "pickup").length, inspections: insp.length,
    protectedVisits: new Set(pre.map((d) => d.vehicleId)).size, protectedRate: vs.length ? (new Set(pre.map((d) => d.vehicleId)).size / vs.length) * 100 : 0,
    preCount: pre.length, ours: ours.length, oursCost: ours.reduce((t, d) => t + (d.repairCost || d.estimate || 0), 0),
    claims: claims.length, claimsWon: claims.filter((d) => d.status === "rejected").length,
    byStage: group(ours, (d) => d.blame), byInspector: group(insp, (e) => e.by), byResponsible: group(ours, (d) => d.pickupBy),
    sent: reports.filter((r) => r.status === "sent").length, pending: reports.filter((r) => r.status === "pending").length,
    dockShare: insp.length ? (insp.filter((e) => e.details.method === "dock").length / insp.length) * 100 : 0,
  };
}

export function ServiceInsights({ visits, events, damages, days = 30 }) {
  const s = serviceStats(visits, events, damages, days);
  const Bars = ({ title, rows, note }) => {
    const max = Math.max(...rows.map((r) => r[1]), 1);
    return (
      <section className="card">
        <h2>{title}</h2>
        {note && <p className="muted small">{note}</p>}
        {rows.length === 0 && <p className="empty">Nothing in this period.</p>}
        {rows.slice(0, 6).map(([k, n]) => <div key={k} className="bar-row"><span>{k}</span><i style={{ width: `${(n / max) * 100}%` }} /><b>{n}</b></div>)}
      </section>
    );
  };
  return (
    <>
      <div className="kpi-row">
        <div className="card kpi"><span>Service visits</span><b>{s.visits}</b><small>{s.pickupVisits} with home / office pickup</small></div>
        <div className="card kpi"><span>Inspections done</span><b>{s.inspections}</b><small>{pct(s.dockShare)} by dock cameras</small></div>
        <div className="card kpi"><span>Cars arriving with damage</span><b>{pct(s.protectedRate)}</b><small>{s.preCount} marks recorded before service — protected</small></div>
        <div className="card kpi"><span>Complaints settled with proof</span><b>{s.claimsWon} / {s.claims}</b><small>customer claims rejected using our photos</small></div>
        <div className="card kpi"><span>Damage caused by us</span><b>{s.ours}</b><small>{inr(s.oursCost)} repair cost</small></div>
        <div className="card kpi"><span>Reports to customers</span><b>{s.sent}</b><small>{s.pending} waiting to be sent</small></div>
      </div>
      <div className="dash-bottom equal">
        <Bars title="Where damage happened (our responsibility)" rows={s.byStage} note="Road = pickup driver, workshop = service, way back = drop driver." />
        <Bars title="Who had the car when it happened" rows={s.byResponsible} />
        <Bars title="Inspections by staff" rows={s.byInspector} />
      </div>
    </>
  );
}

// Small helper for timeline-like lists
export const when = (d) => `${date(d)} ${time(d)}`;
