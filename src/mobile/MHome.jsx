// Home: today's work at the top, then the vehicle list with filters   (Flutter: vehicles_screen.dart)
import { useState } from "react";
import { Link } from "react-router-dom";
import { Search, ChevronRight, KeyRound, CarFront } from "lucide-react";
import { HANDOVER } from "../logic/handover.js";
import { useScenario } from "../logic/store.jsx";
import { statusOf } from "../logic/lifecycle.js";
import { relative } from "../logic/format.js";
import { onVehicle } from "../logic/damage.js";
import VehicleImage from "../components/VehicleImage.jsx";
import { TabBar, StatusPill, handoverFor } from "./parts.jsx";

const ORDER = ["overdue", "in_use", "reserved", "available", "review", "maintenance", "retired"];

import { accessLevel } from "../logic/lifecycle.js";
import MHomeManager from "./MHomeManager.jsx";
import MHomeOwner from "./MHomeOwner.jsx";
import MServiceHome from "./MService.jsx";

// Home depends on the role: staff → tasks, manager → today, owner → business overview
export default function MHome() {
  const { user, scenario } = useScenario();
  const role = accessLevel(user);
  if (scenario.fleetLifecycle === "service") return <MServiceHome />;
  return role === "owner" ? <MHomeOwner /> : role === "manager" ? <MHomeManager /> : <MStaffHome />;
}

// STAFF / CHAUFFEUR home: hand over + receive, my task list
function MStaffHome() {
  const { scenario, user, vehicles, damages } = useScenario();
  const [filter, setFilter] = useState("todo");
  const [q, setQ] = useState("");

  const returns = vehicles.filter((v) => v.status === "in_use");
  const overdue = returns.filter((v) => statusOf(v) === "overdue");
  const pickups = vehicles.filter((v) => handoverFor(v, scenario) === "pickup");
  const review = vehicles.filter((v) => v.status === "review");
  const mine = damages.filter((d) => d.foundBy === user.name && ["open", "disputed"].includes(d.status)).length;

  const FILTERS = {
    todo: ["To do", (v) => handoverFor(v, scenario) && (v.status !== "available")],
    in_use: ["To receive", (v) => v.status === "in_use"],
    reserved: ["To hand over", (v) => v.status === "reserved"],
    all: ["All", () => true],
  };
  const list = vehicles
    .filter(FILTERS[filter][1])
    .filter((v) => !q || `${v.model} ${v.reg} ${v.customer || ""}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => ORDER.indexOf(statusOf(a)) - ORDER.indexOf(statusOf(b)));
  const hour = new Date().getHours();

  return (
    <div className="m-page">
      <header className="m-hero">
        <p>{hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening"}</p>
        <h1>{user.name.split(" ")[0]}</h1>
        <small>{user.role} · {scenario.name}</small>
        <div className="m-actions">
          <Link to="/m/select/pickup" className="m-action give">
            <span className="m-action-icon"><KeyRound size={24} /></span>
            <b>{HANDOVER.pickup.label}</b>
            <small>{pickups.length} ready</small>
          </Link>
          <Link to="/m/select/return" className="m-action take">
            <span className="m-action-icon"><CarFront size={24} /></span>
            <b>{HANDOVER.return.label}</b>
            <small>{returns.length} out{overdue.length > 0 && <em> · {overdue.length} overdue</em>}</small>
          </Link>
        </div>
        {review.length > 0 && <p className="m-hero-note">{review.length} vehicle(s) waiting for a manager's damage review</p>}
      </header>

      <div className="m-body">
        <div className="m-search"><Search size={16} /><input placeholder="Search model, number plate, customer" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <div className="m-chips">
          {Object.entries(FILTERS).map(([k, [label]]) => (
            <button key={k} className={filter === k ? "on" : ""} onClick={() => setFilter(k)}>{label}</button>
          ))}
        </div>

        {list.length === 0 && <p className="m-empty">Nothing here right now.</p>}
        {list.map((v) => {
          const type = handoverFor(v, scenario);
          const known = damages.filter((d) => d.vehicleId === v.id && onVehicle(d)).length;
          return (
            <Link key={v.id} to={`/m/vehicle/${v.id}`} className="m-card m-vehicle">
              <VehicleImage vehicle={v} className="m-thumb" />
              <div className="m-grow">
                <b>{v.model}</b>
                <span className="m-reg">{v.reg}</span>
                <small>
                  {v.customer && `${v.customer} · `}
                  {v.status === "in_use" && v.dueAt ? `due ${relative(v.dueAt)}` : known ? `${known} known damage` : ""}
                </small>
              </div>
              <div className="m-right">
                <StatusPill vehicle={v} scenario={scenario} />
                {type && <span className="m-next">{HANDOVER[type].short} <ChevronRight size={14} /></span>}
              </div>
            </Link>
          );
        })}
      </div>
      <TabBar />
    </div>
  );
}
