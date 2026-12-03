// Whole fleet with status filters — managers and owners   (Flutter: fleet_screen.dart)
import { useState } from "react";
import { Link } from "react-router-dom";
import { Search } from "lucide-react";
import { useScenario } from "../logic/store.jsx";
import { statusOf, STATUS } from "../logic/lifecycle.js";
import { onVehicle } from "../logic/damage.js";
import { relative } from "../logic/format.js";
import VehicleImage from "../components/VehicleImage.jsx";
import { AppBar, TabBar, StatusPill } from "./parts.jsx";

const ORDER = ["overdue", "review", "in_use", "reserved", "available", "maintenance", "retired"];

export default function MFleet() {
  const { scenario, vehicles, damages } = useScenario();
  const [filter, setFilter] = useState("all");
  const [q, setQ] = useState("");
  const count = (s) => vehicles.filter((v) => statusOf(v) === s).length;
  const list = vehicles
    .filter((v) => filter === "all" || statusOf(v) === filter)
    .filter((v) => !q || `${v.model} ${v.reg} ${v.customer || ""}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => ORDER.indexOf(statusOf(a)) - ORDER.indexOf(statusOf(b)));

  return (
    <div className="m-page">
      <AppBar title={scenario.vehiclesLabel === "Visits" ? "Visits" : "Fleet"} sub={`${vehicles.length} ${scenario.vehiclesLabel === "Visits" ? "service visits" : "vehicles"}`} />
      <div className="m-body">
        <div className="m-search"><Search size={16} /><input placeholder="Search model, number plate, customer" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <div className="m-chips">
          <button className={filter === "all" ? "on" : ""} onClick={() => setFilter("all")}>All</button>
          {ORDER.filter(count).map((s) => (
            <button key={s} className={filter === s ? "on" : ""} onClick={() => setFilter(s)}>{scenario.labels?.[s] || STATUS[s].label} {count(s)}</button>
          ))}
        </div>
        {list.map((v) => {
          const known = damages.filter((d) => d.vehicleId === v.id && onVehicle(d)).length;
          return (
            <Link key={v.id} to={`/m/vehicle/${v.id}`} className="m-card m-vehicle">
              <VehicleImage vehicle={v} className="m-thumb" />
              <div className="m-grow">
                <b>{v.model}</b>
                <span className="m-reg">{v.reg}</span>
                <small>{[v.customer, v.dueAt && v.status === "in_use" ? `due ${relative(v.dueAt)}` : null, known ? `${known} damage on record` : null].filter(Boolean).join(" · ") || v.category}</small>
              </div>
              <div className="m-right"><StatusPill vehicle={v} scenario={scenario} /></div>
            </Link>
          );
        })}
      </div>
      <TabBar />
    </div>
  );
}
