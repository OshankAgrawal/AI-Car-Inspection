// Vehicle grid with search and status filter.
import { useState } from "react";
import { motion } from "motion/react";
import { Link, useSearchParams } from "react-router-dom";
import { Search, Plus } from "lucide-react";
import { useScenario } from "../logic/store.jsx";
import { statusOf, STATUS } from "../logic/lifecycle.js";
import VehicleCard from "../components/VehicleCard.jsx";
import { stagger } from "../animations/motion.js";

export default function Vehicles() {
  const { scenario, vehicles } = useScenario();
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState("");

  const status = params.get("status") || "all";
  const statuses = [...new Set(vehicles.map(statusOf))];

  // Filters: status → search text
  const shown = vehicles
    .filter((v) => status === "all" || statusOf(v) === status)
    .filter((v) => (v.model + v.reg + (v.customer || "")).toLowerCase().includes(query.toLowerCase()));

  return (
    <>
      <div className="page-head">
        <div>
          <p className="eyebrow">{shown.length} of {vehicles.length} vehicles</p>
          <h1>{scenario.vehiclesLabel}</h1>
        </div>
        {scenario.id === "service" ? <Link to="/visits/new" className="btn primary"><Plus size={16} /> New visit</Link> : <Link to="/vehicles/new" className="btn primary"><Plus size={16} /> Add vehicle</Link>}
      </div>

      <div className="toolbar">
        <label className="search">
          <Search size={16} />
          <input placeholder="Search model, plate or name" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
      </div>

      <div className="chips">
        {["all", ...statuses].map((s) => (
          <button key={s} className={`chip ${status === s ? "on" : ""}`} onClick={() => setParams(s === "all" ? {} : { status: s })}>
            {s === "all" ? "All" : scenario.labels?.[s] || STATUS[s].label}
          </button>
        ))}
      </div>

      <motion.div className="vgrid" {...stagger} key={status}>
        {shown.map((v) => <VehicleCard key={v.id} vehicle={v} />)}
      </motion.div>
      {shown.length === 0 && <p className="empty">No vehicles match these filters.</p>}
    </>
  );
}
