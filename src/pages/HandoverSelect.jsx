// Step 0 of a handover / inspection: choose what you are doing, then pick the vehicle.
// URL: /handover/new/:type
//   Rental / Hotel / Bikes: type = pickup (Hand over) | return (Receive)
//   Service station      : type = checkin | pickup | arrival | delivery | drop (tabs = the stages of your role)
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Search, KeyRound, CarFront, ChevronRight, Cctv, Smartphone } from "lucide-react";
import { useScenario } from "../logic/store.jsx";
import { HANDOVER, vehiclesFor, actionLabel, actionShort } from "../logic/handover.js";
import { STAGES, myStages } from "../logic/service.js";
import { relative } from "../logic/format.js";
import { Plate, StatusBadge } from "../components/ui.jsx";
import VehicleImage from "../components/VehicleImage.jsx";

export default function HandoverSelect() {
  const { type } = useParams();
  const navigate = useNavigate();
  const { scenario, user, vehicles } = useScenario();
  const [q, setQ] = useState("");
  const service = scenario.fleetLifecycle === "service";
  const tabs = service
    ? myStages(user).map((s) => [s, STAGES[s].label, STAGES[s].where === "dock" ? Cctv : Smartphone])
    : [["pickup", HANDOVER.pickup.label, KeyRound], ["return", HANDOVER.return.label, CarFront]];
  const list = vehiclesFor(type, vehicles, scenario)
    .filter((v) => !q || `${v.model} ${v.reg} ${v.customer || ""} ${v.jobNo || ""}`.toLowerCase().includes(q.toLowerCase()));
  const hint = service
    ? STAGES[type]?.compare ? `Compare the car with the previous inspection. Anything new goes to the Workshop Manager (${STAGES[type].blame.toLowerCase()}).` : "Record the car's condition before we take responsibility. AI marks existing damage."
    : type === "pickup"
      ? "Choose the vehicle you are giving out. You will record a walk-around video, note any existing marks and get the customer's OTP."
      : "Choose the vehicle that came back. You will record a walk-around video, the AI checks it for new damage, and the customer confirms with OTP.";

  return (
    <div className="ho-select">
      <p className="eyebrow">{service ? "New inspection" : "New handover"}</p>
      <h1>What are you doing?</h1>
      <div className="ho-tabs" style={{ gridTemplateColumns: `repeat(${Math.min(tabs.length, 3)}, 1fr)` }}>
        {tabs.map(([t, label, Icon]) => <Link key={t} to={`/handover/new/${t}`} className={type === t ? "on" : ""}><Icon size={18} /> {label}</Link>)}
      </div>
      <p className="muted">{hint}</p>
      <div className="search"><Search size={16} /><input placeholder={`Search model, number plate${service ? ", job no." : ""} or customer`} value={q} onChange={(e) => setQ(e.target.value)} /></div>
      {list.length === 0 && <p className="empty">{q ? "No match." : service ? `No car is waiting for ${actionLabel(type, scenario).toLowerCase()}.` : HANDOVER[type]?.empty}</p>}
      {service && <Link to="/visits/new" className="btn ghost">+ Car not in the list? Open a new visit</Link>}
      <div className="ho-list">
        {list.map((v) => (
          <button key={v.id} className="card ho-vehicle" onClick={() => navigate(`/handover/${v.id}/${type}`)}>
            <VehicleImage vehicle={v} className="task-img" />
            <span className="task-body">
              <strong>{v.model}{v.jobNo ? <span className="muted small"> · {v.jobNo}</span> : null}</strong>
              <Plate reg={v.reg} />
              <span className="small muted">{v.customer || "No customer yet"}{v.address ? ` · ${v.address}` : ""}{v.dueAt ? ` · due ${relative(v.dueAt)}` : ""}</span>
            </span>
            <StatusBadge vehicle={v} />
            <span className="btn primary sm">{actionShort(type, scenario)} <ChevronRight size={14} /></span>
          </button>
        ))}
      </div>
    </div>
  );
}
