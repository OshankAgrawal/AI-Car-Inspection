// One vehicle: photo, status, known damage, recent activity, start handover   (Flutter: vehicle_screen.dart)
import { useNavigate, useParams } from "react-router-dom";
import { Clock, UserRound, Gauge } from "lucide-react";
import { useScenario } from "../logic/store.jsx";
import { onVehicle } from "../logic/damage.js";
import { relative, date, time } from "../logic/format.js";
import { DamageBadge } from "../components/damage.jsx";
import DamageMap from "../components/DamageMap.jsx";
import VehicleImage from "../components/VehicleImage.jsx";
import { AppBar, StatusPill, handoverFor } from "./parts.jsx";
import { actionLabel } from "../logic/handover.js";
import { STAGES, stagesOf, settingsOf, whatsappUrl } from "../logic/service.js";
import { useStore } from "../logic/store.jsx";
import { MessageCircle, Check } from "lucide-react";

export default function MVehicle() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { scenario, user, vehicles, damages, events } = useScenario();
  const { state, actions } = useStore();
  const settings = settingsOf(state);
  const v = vehicles.find((x) => x.id === id);
  if (!v) return <div className="m-page"><AppBar title="Not found" back /></div>;

  const type = handoverFor(v, scenario);
  const known = damages.filter((d) => d.vehicleId === v.id && onVehicle(d));
  const recent = events.filter((e) => e.vehicleId === v.id).slice(-5).reverse();

  return (
    <div className="m-page">
      <AppBar title={v.model} sub={v.reg} back />
      <div className="m-body">
        <VehicleImage vehicle={v} className="m-cover" />
        <div className="m-card m-facts">
          <div><span>Status</span><StatusPill vehicle={v} scenario={scenario} /></div>
          {v.customer && <div><span><UserRound size={14} /> Customer</span><b>{v.customer}</b></div>}
          {v.dueAt && <div><span><Clock size={14} /> Due back</span><b>{relative(v.dueAt)}</b></div>}
          {v.jobNo && <div><span>Job / RO no.</span><b>{v.jobNo}</b></div>}
          {v.jobNo && <div><span>Comes in by</span><b>{v.mode === "pickup" ? `Pickup · ${v.address || ""}` : "Drop-off"}</b></div>}
          {v.phone && <div><span>Phone</span><b>{v.phone}</b></div>}
          {v.odometer && <div><span><Gauge size={14} /> Odometer</span><b>{v.odometer} km</b></div>}
        </div>

        {v.jobNo && (
          <>
            <h3 className="m-h">Inspections</h3>
            <div className="m-card">
              {stagesOf(v).map((s) => {
                const r = v.reports?.[s];
                return (
                  <div key={s} className="m-line">
                    <span className={`m-rank ${r ? "" : "neg"}`}>{r ? <Check size={14} /> : "·"}</span>
                    <span className="m-grow"><b>{STAGES[s].label}</b><small>{r ? (r.status === "sent" ? `Report sent${r.by === "auto" ? " automatically" : ""}` : "Report not sent yet") : STAGES[s].from === v.status ? "Next" : "Not done"}</small></span>
                    {r?.status === "pending" && <a className="m-btn primary small" href={whatsappUrl(v, s)} target="_blank" rel="noreferrer" onClick={() => actions.sendReport(v, s, user, settings.channel)}><MessageCircle size={14} /> Send</a>}
                  </div>
                );
              })}
              <a className="m-link" href={`/visit/${v.id}/report`}>Full visit report (complaint proof) →</a>
            </div>
          </>
        )}

        <h3 className="m-h">Damage already on record <span className="m-count">{known.length}</span></h3>
        <div className="m-card">
          <DamageMap vehicle={v} damages={known} compact />
          {known.length === 0 && <p className="m-empty">No known damage.</p>}
          {known.map((d) => (
            <div key={d.id} className="m-line">
              <span className="m-grow"><b>{d.type} · {d.part}</b><small>{d.severity} · {date(d.foundAt)}</small></span>
              <DamageBadge status={d.status} />
            </div>
          ))}
        </div>

        <h3 className="m-h">Recent activity</h3>
        <div className="m-card">
          {recent.length === 0 && <p className="m-empty">No activity yet.</p>}
          {recent.map((e) => (
            <div key={e.id} className="m-line">
              <span className="m-dot" />
              <span className="m-grow"><b>{e.title}</b><small>{e.by} · {date(e.at)} {time(e.at)}</small></span>
            </div>
          ))}
        </div>
      </div>
      <footer className="m-footer">
        {type ? (
          <button className="m-btn primary" onClick={() => navigate(`/m/handover/${v.id}/${type}`)}>
            {actionLabel(type, scenario)}
          </button>
        ) : (
          <p className="m-hint">No handover needed now. {v.status === "review" ? "A manager is reviewing damage on this vehicle." : ""}</p>
        )}
      </footer>
    </div>
  );
}
