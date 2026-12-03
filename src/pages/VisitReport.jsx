// Customer / complaint report of one service visit: every inspection with photos, damage and confirmation.
// URL: /visit/:id/report   (?stage=checkin → only that inspection). Print or save as PDF.
import { useParams, useSearchParams, Link } from "react-router-dom";
import { Printer, ArrowLeft, MessageCircle, ShieldCheck } from "lucide-react";
import { useScenario } from "../logic/store.jsx";
import { STAGES, CONFIRM, CAPTURE, whatsappUrl } from "../logic/service.js";
import { mediaUrl } from "../logic/api.js";
import { date, time } from "../logic/format.js";
import DamageMap from "../components/DamageMap.jsx";

export default function VisitReport() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const only = params.get("stage");
  const { vehicles, events, damages } = useScenario();
  const v = vehicles.find((x) => x.id === id);
  if (!v) return <p className="empty">Report not found (sign in first).</p>;
  const insp = events.filter((e) => e.vehicleId === id && e.details?.stage && (!only || e.details.stage === only)).sort((a, b) => new Date(a.at) - new Date(b.at));
  const dm = damages.filter((d) => d.vehicleId === id);

  return (
    <div className="report-page">
      <div className="no-print row gap" style={{ marginBottom: 16 }}>
        <Link to={`/vehicles/${id}`} className="btn ghost sm"><ArrowLeft size={14} /> Back</Link>
        <button className="btn primary sm" onClick={() => window.print()}><Printer size={14} /> Print / save PDF</button>
        <a className="btn ghost sm" href={whatsappUrl(v, only)} target="_blank" rel="noreferrer"><MessageCircle size={14} /> WhatsApp to customer</a>
      </div>
      <header className="report-head">
        <div><b>Robotronix · AI Car Inspection</b><p className="muted small">Vehicle inspection report{only ? ` — ${STAGES[only].label}` : " — full service visit"}</p></div>
        <ShieldCheck size={32} />
      </header>
      <dl className="facts">
        <div><dt>Car</dt><dd>{v.model} · <span className="mono">{v.reg}</span></dd></div>
        <div><dt>Job / RO no.</dt><dd>{v.jobNo}</dd></div>
        <div><dt>Customer</dt><dd>{v.customer} {v.phone ? `· ${v.phone}` : ""}</dd></div>
        <div><dt>Visit type</dt><dd>{v.mode === "pickup" ? `Home / office pickup · ${v.address || ""}` : "Drop-off at station"}</dd></div>
      </dl>

      {insp.length === 0 && <p className="empty">No inspection sealed yet.</p>}
      {insp.map((e) => {
        const st = e.details.stage;
        const found = dm.filter((d) => d.eventId === e.id || (d.stage === st && !d.eventId));
        const pics = Object.values(e.details.files || {});
        return (
          <section key={e.id} className="card report-stage">
            <h2>{STAGES[st]?.label} <span className="muted small">· {date(e.at)} {time(e.at)}</span></h2>
            <p className="small muted">
              By {e.by} · {STAGES[st]?.where === "dock" ? "at the station dock" : "at the customer's location"} · {CAPTURE[e.details.method] || "—"} ·
              customer confirmation: {CONFIRM[e.details.confirm] || "—"} · seal <span className="mono">{e.seal}</span>
            </p>
            <div className="report-photos">
              {pics.slice(0, 8).map((p) => <img key={p} src={mediaUrl(p)} alt="" />)}
              {(e.details.shots || []).slice(0, 8).map((p, i) => <figure key={i}><img src={p.url} alt={p.label} /><figcaption className="small muted">{p.label}</figcaption></figure>)}
              {!pics.length && !(e.details.shots || []).length && v.image && <img src={`/vehicles/${v.image}.jpg`} alt="" />}
              {e.details.video && <a className="btn ghost sm" href={mediaUrl(e.details.video)} target="_blank" rel="noreferrer">Watch walk-around video</a>}
            </div>
            {found.length === 0 ? <p>No damage {STAGES[st]?.compare ? "new since the previous inspection" : "found"}.</p> : (
              <ul>{found.map((d) => <li key={d.id}><b>{d.type} · {d.part}</b> ({d.severity}) — {d.status === "noted" ? "already on the car when received" : d.blame || d.status}</li>)}</ul>
            )}
          </section>
        );
      })}
      <section className="card">
        <h2>All marks on record</h2>
        <DamageMap vehicle={v} damages={dm.filter((d) => d.status !== "rejected")} />
      </section>
      <p className="muted small">Photos and timestamps are sealed: a record cannot be changed after it is saved.</p>
    </div>
  );
}
