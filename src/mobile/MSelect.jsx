// Choose Hand over / Receive, then pick the vehicle   (Flutter: select_screen.dart)
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Search, ChevronRight, KeyRound, CarFront } from "lucide-react";
import { useScenario } from "../logic/store.jsx";
import { HANDOVER, vehiclesFor, actionLabel, actionShort } from "../logic/handover.js";
import { STAGES, myStages } from "../logic/service.js";
import { relative } from "../logic/format.js";
import VehicleImage from "../components/VehicleImage.jsx";
import { AppBar, StatusPill } from "./parts.jsx";

export default function MSelect() {
  const { type } = useParams();
  const navigate = useNavigate();
  const { scenario, user, vehicles } = useScenario();
  const service = scenario.fleetLifecycle === "service";
  const [q, setQ] = useState("");
  const list = vehiclesFor(type, vehicles, scenario)
    .filter((v) => !q || `${v.model} ${v.reg} ${v.customer || ""}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="m-page">
      <AppBar title={actionLabel(type, scenario)} sub="Choose the vehicle" back={() => navigate("/m/home")} />
      <div className="m-body">
        {service ? (
          <div className="m-chips">{myStages(user).map((s) => <Link key={s} to={`/m/select/${s}`} replace className={`m-chip-link ${type === s ? "on" : ""}`}>{STAGES[s].short}</Link>)}</div>
        ) : <div className="m-seg big">
          <Link to="/m/select/pickup" replace className={type === "pickup" ? "on" : ""}><KeyRound size={16} /> Hand over</Link>
          <Link to="/m/select/return" replace className={type === "return" ? "on" : ""}><CarFront size={16} /> Receive</Link>
        </div>}
        <p className="m-hint">{service ? (STAGES[type]?.compare ? `Compare with the previous inspection. New damage goes to the Workshop Manager.` : "Record the car's condition before we take responsibility.") : type === "pickup" ? "Giving a vehicle to the customer. Note any marks before it leaves." : "A vehicle has come back. The AI checks the video for new damage."}</p>
        <div className="m-search"><Search size={16} /><input placeholder="Search model, number plate, customer" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        {list.length === 0 && <p className="m-empty">{q ? "No match." : service ? "No car waiting for this inspection." : HANDOVER[type].empty}</p>}
        {service && <Link to="/m/visit/new" className="m-btn ghost">+ Car not listed? New visit</Link>}
        {list.map((v) => (
          <button key={v.id} className="m-card m-vehicle m-row-btn" onClick={() => navigate(`/m/handover/${v.id}/${type}`)}>
            <VehicleImage vehicle={v} className="m-thumb" />
            <span className="m-grow">
              <b>{v.model}</b>
              <span className="m-reg">{v.reg}{v.jobNo ? ` · ${v.jobNo}` : ""}</span>
              <small>{v.customer || "No customer yet"}{v.dueAt ? ` · due ${relative(v.dueAt)}` : ""}</small>
            </span>
            <span className="m-right">
              <StatusPill vehicle={v} scenario={scenario} />
              <span className="m-next">{actionShort(type, scenario)} <ChevronRight size={14} /></span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
