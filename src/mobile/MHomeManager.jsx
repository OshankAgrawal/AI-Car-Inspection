// MANAGER home ("Today") — Branch Manager / Transport Manager   (Flutter: manager_home_screen.dart)
// What matters most: damage waiting for my decision, overdue vehicles, today's handovers, fleet availability.
import { Link, useNavigate } from "react-router-dom";
import { KeyRound, CarFront, ChevronRight, AlertTriangle } from "lucide-react";
import { useScenario } from "../logic/store.jsx";
import { statusOf, STATUS } from "../logic/lifecycle.js";
import { HANDOVER, vehiclesFor, handoverFor } from "../logic/handover.js";
import { damageStats, isOpenCase } from "../logic/damage.js";
import { inr, relative } from "../logic/format.js";
import VehicleImage from "../components/VehicleImage.jsx";
import { TabBar, StatusPill, Tile } from "./parts.jsx";

const FLEET_ORDER = ["available", "reserved", "in_use", "overdue", "review", "maintenance"];
const BAR = { available: "#0f6b45", reserved: "#6d8fe6", in_use: "#1d4ed8", overdue: "#b42318", review: "#d29a2c", maintenance: "#8a94a3" };

export default function MHomeManager() {
  const { scenario, user, vehicles, damages } = useScenario();
  const navigate = useNavigate();
  const ds = damageStats(damages);
  const give = vehiclesFor("pickup", vehicles, scenario);
  const take = vehiclesFor("return", vehicles, scenario);
  const overdue = take.filter((v) => statusOf(v) === "overdue");
  const counts = Object.fromEntries(FLEET_ORDER.map((s) => [s, vehicles.filter((v) => statusOf(v) === s).length]));
  const active = vehicles.filter((v) => v.status !== "retired").length || 1;
  const dayEnd = Date.now() + 24 * 3600000;
  const schedule = [
    ...take.filter((v) => new Date(v.dueAt) < dayEnd),
    ...vehicles.filter((v) => v.status === "reserved"),
  ].sort((a, b) => new Date(a.dueAt || 0) - new Date(b.dueAt || 0));
  const oldest = ds.oldestOpen;
  const hour = new Date().getHours();

  return (
    <div className="m-page">
      <header className="m-hero">
        <p>{hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening"}</p>
        <h1>{user.name.split(" ")[0]}</h1>
        <small>{user.role} · {scenario.name}</small>
        <div className="m-actions slim">
          <Link to="/m/select/pickup" className="m-action give"><KeyRound size={18} /><b>{HANDOVER.pickup.short}</b><small>{give.length} ready</small></Link>
          <Link to="/m/select/return" className="m-action take"><CarFront size={18} /><b>{HANDOVER.return.short}</b><small>{take.length} out</small></Link>
        </div>
      </header>

      <div className="m-body">
        <h3 className="m-h">Needs you</h3>
        <div className="m-tiles">
          <Tile label="Damage to decide" value={ds.open} tone={ds.open ? "red" : ""} note={ds.open ? inr(ds.openValue) + " pending" : "All clear"} onClick={() => navigate("/m/damage")} />
          <Tile label="Disputes" value={ds.disputed} tone={ds.disputed ? "amber" : ""} note="customer disagrees" onClick={() => navigate("/m/damage?tab=disputed")} />
          <Tile label="Overdue returns" value={overdue.length} tone={overdue.length ? "red" : ""} note="call the customer" onClick={() => navigate("/m/select/return")} />
          <Tile label="In repair" value={ds.inRepair} tone="blue" note="at the workshop" onClick={() => navigate("/m/damage?tab=repair")} />
        </div>
        {oldest && (
          <Link to={`/m/case/${oldest.id}`} className="m-card m-banner">
            <b><AlertTriangle size={14} /> Oldest open case: {oldest.type} · {oldest.part}</b>
            <small>Waiting {relative(oldest.foundAt).replace(" ago", "")} · decide now →</small>
          </Link>
        )}

        <h3 className="m-h">Fleet right now <span className="m-count">{vehicles.length}</span></h3>
        <Link to="/m/fleet" className="m-card">
          <div className="m-stack">{FLEET_ORDER.map((s) => counts[s] > 0 && <i key={s} style={{ flex: counts[s], background: BAR[s] }} />)}</div>
          <div className="m-legend">
            {FLEET_ORDER.map((s) => <span key={s}><i style={{ background: BAR[s] }} />{scenario.labels?.[s] || STATUS[s].label} <b>{counts[s]}</b></span>)}
          </div>
          <small className="muted">{Math.round((counts.available / active) * 100)}% ready to go</small>
        </Link>

        <h3 className="m-h">Next 24 hours <span className="m-count">{schedule.length}</span></h3>
        {schedule.length === 0 && <p className="m-empty">Nothing scheduled.</p>}
        {schedule.slice(0, 6).map((v) => {
          const type = handoverFor(v, scenario);
          return (
            <Link key={v.id} to={`/m/vehicle/${v.id}`} className="m-card m-vehicle">
              <VehicleImage vehicle={v} className="m-thumb" />
              <div className="m-grow">
                <b>{v.model}</b>
                <span className="m-reg">{v.reg}</span>
                <small>{type === "pickup" ? "Hand over to" : "Back from"} {v.customer || "—"}{v.dueAt ? ` · ${relative(v.dueAt)}` : ""}</small>
              </div>
              <div className="m-right"><StatusPill vehicle={v} scenario={scenario} /><span className="m-next">{HANDOVER[type]?.short} <ChevronRight size={14} /></span></div>
            </Link>
          );
        })}
      </div>
      <TabBar />
    </div>
  );
}
