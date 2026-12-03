// Customer damage report — a printable proof sheet (Print → Save as PDF) to send before / with a charge.
import { Link, useParams } from "react-router-dom";
import { Printer, ArrowLeft, ShieldCheck } from "lucide-react";
import { useScenario } from "../logic/store.jsx";
import { inr, date, time } from "../logic/format.js";
import { evidenceFor } from "./DamageCase.jsx";
import { Evidence } from "../components/damage.jsx";
import DamageMap from "../components/DamageMap.jsx";

export default function DamageReport() {
  const { id } = useParams();
  const { scenario, vehicles, damages, events } = useScenario();
  const d = damages.find((x) => x.id === id);
  if (!d) return <p className="empty">Report not found. <Link to="/damage">Back</Link></p>;
  const v = vehicles.find((x) => x.id === d.vehicleId);
  const { before, after } = evidenceFor(d, events);
  // All damage from the same handover goes on one report
  const items = d.eventId ? damages.filter((x) => x.eventId === d.eventId && x.status !== "rejected") : [d];
  const total = items.reduce((t, x) => t + (x.charge || (x.status === "open" ? x.estimate : 0) || 0), 0);

  return (
    <div className="print-page">
      <div className="no-print row-between">
        <Link to={`/damage/${d.id}`} className="back"><ArrowLeft size={16} /> Back to case</Link>
        <button className="btn primary" onClick={() => window.print()}><Printer size={16} /> Print / Save PDF</button>
      </div>

      <header className="print-head">
        <div><div className="brand dark">Robotronix<span>.</span></div><p className="muted small">{scenario.name}</p></div>
        <div className="right"><h1>Vehicle damage report</h1><p className="mono small">Ref {d.id.slice(0, 8).toUpperCase()} · {date(new Date())}</p></div>
      </header>

      <section className="print-grid">
        <dl className="facts">
          <div><dt>Vehicle</dt><dd>{v?.model}</dd></div>
          <div><dt>Registration</dt><dd className="mono">{v?.reg}</dd></div>
          <div><dt>{scenario.id === "hotel" ? "Guest / chauffeur" : "Customer"}</dt><dd>{d.customer || "—"}</dd></div>
          <div><dt>Pickup</dt><dd>{before ? `${date(before.at)} ${time(before.at)}` : "—"}</dd></div>
          <div><dt>Return</dt><dd>{after ? `${date(after.at)} ${time(after.at)}` : date(d.foundAt)}</dd></div>
          <div><dt>Inspected by</dt><dd>{d.foundBy}</dd></div>
        </dl>
        <DamageMap vehicle={v} damages={items} compact />
      </section>

      <h2>Damage found</h2>
      <table className="data-table print-table">
        <thead><tr><th>Part</th><th>Damage</th><th>Severity</th><th>Detected</th><th>Amount</th></tr></thead>
        <tbody>
          {items.map((x) => (
            <tr key={x.id}><td>{x.part}</td><td>{x.type}{x.note ? <span className="small muted"> — {x.note}</span> : null}</td><td>{x.severity}</td>
              <td>{x.source === "manual" ? "Staff" : "AI + staff verified"}</td><td className="mono">{inr(x.charge || (x.status === "open" ? x.estimate : 0) || 0)}</td></tr>
          ))}
          <tr><td colSpan={4}><b>Total</b></td><td className="mono"><b>{inr(total)}</b></td></tr>
        </tbody>
      </table>

      <h2>Evidence</h2>
      <div className="evidence-grid">
        <Evidence title="At pickup" event={before} vehicle={v} />
        <Evidence title="At return" event={after} vehicle={v} />
      </div>

      <p className="print-foot small">
        <ShieldCheck size={14} /> The pickup and return records were sealed at the time of handover (seal codes above) and cannot be edited.
        The {scenario.id === "hotel" ? "guest / chauffeur" : "customer"} confirmed each handover with a one-time password.
        Damage marked "AI + staff verified" was detected by the AI inspection and confirmed by a staff member on site.
        To dispute this report, reply within 7 days quoting the reference above.
      </p>
    </div>
  );
}
