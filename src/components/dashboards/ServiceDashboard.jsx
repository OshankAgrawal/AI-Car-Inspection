// SERVICE STATION dashboards — one per role:
//   Service Advisor  : dock inspections waiting (check-in / arrival / delivery), reports to send
//   Pickup Driver    : pickups and drops at the customer's place
//   Workshop Manager : cars held for new damage, live floor status, complaint lookup, where damage happens
//   Owner / Super Admin: protection numbers (pre-existing damage, complaints won, damage we caused), settings
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Plus, Search, Cctv, Smartphone, ChevronRight, Settings, AlertTriangle } from "lucide-react";
import { useScenario, useStore } from "../../logic/store.jsx";
import { accessLevel } from "../../logic/lifecycle.js";
import { STAGES, myStages, stageFor, pendingReports, settingsOf, isSuperAdmin, CAPTURE, CONFIRM, CHANNEL } from "../../logic/service.js";
import { isOpenCase } from "../../logic/damage.js";
import { relative } from "../../logic/format.js";
import { Greeting } from "./parts.jsx";
import { Plate, StatusBadge } from "../ui.jsx";
import VehicleImage from "../VehicleImage.jsx";
import { ReportActions, ServiceInsights, StageTracker } from "../service.jsx";

// Stage buttons with how many cars wait for each
function StageButtons({ stages, visits }) {
  return (
    <div className="stage-buttons">
      {stages.map((s) => {
        const n = visits.filter((v) => stageFor(v) === s).length;
        return (
          <Link key={s} to={`/handover/new/${s}`} className={`stage-btn ${STAGES[s].where}`}>
            {STAGES[s].where === "dock" ? <Cctv size={22} /> : <Smartphone size={22} />}
            <span><b>{STAGES[s].label}</b><small>{STAGES[s].where === "dock" ? "At the dock" : "At customer's home / office"}</small></span>
            <em>{n}</em>
          </Link>
        );
      })}
    </div>
  );
}

function VisitRow({ v, scenario, events }) {
  const s = stageFor(v);
  return (
    <div className="card task">
      <VehicleImage vehicle={v} className="task-img" />
      <div className="task-body">
        <strong>{v.model} <span className="muted small">· {v.jobNo}</span></strong>
        <Plate reg={v.reg} />
        <span className="small muted">{v.customer}{v.address ? ` · ${v.address}` : ""}{v.info?.["Pickup slot"] ? ` · ${v.info["Pickup slot"]}` : ""}</span>
        <StageTracker visit={v} events={events} />
      </div>
      {s ? <Link to={`/handover/${v.id}/${s}`} className="btn primary sm">{STAGES[s].short} <ChevronRight size={14} /></Link> : <StatusBadge vehicle={v} />}
    </div>
  );
}

export default function ServiceDashboard() {
  const { scenario, user, vehicles, events, damages } = useScenario();
  const { state } = useStore();
  const settings = settingsOf(state);
  const role = accessLevel(user);
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [days, setDays] = useState(30);
  const live = vehicles.filter((v) => v.status !== "available");
  const pending = pendingReports(vehicles);
  const held = vehicles.filter((v) => v.status === "review");
  const count = (st) => vehicles.filter((v) => v.status === st).length;

  // ---------- Advisor / Driver ----------
  if (role === "staff") {
    const stages = myStages(user);
    const queue = live.filter((v) => stages.includes(stageFor(v)));
    const toSend = pending.filter((r) => stages.includes(r.stage));
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const mine = events.filter((e) => e.by === user.name && e.details?.stage && new Date(e.at) >= today).length;
    return (
      <>
        <Greeting user={user} subtitle={user.role === "Pickup Driver" ? "Pickups and drops" : "Dock inspections"} />
        <div className="row-between"><p className="muted">{mine} inspection(s) sealed by you today.</p><Link to="/visits/new" className="btn primary"><Plus size={16} /> New visit</Link></div>
        <StageButtons stages={stages} visits={vehicles} />
        <div className="dash-bottom equal">
          <section>
            <h2 className="task-title">Waiting for you ({queue.length})</h2>
            <div className="task-list">
              {queue.length === 0 && <p className="empty">Nothing waiting.</p>}
              {queue.map((v) => <VisitRow key={v.id} v={v} scenario={scenario} events={events} />)}
            </div>
          </section>
          <section className="card">
            <h2>Reports to send ({toSend.length})</h2>
            <p className="muted small">Sending is {Object.values(settings.send).every((x) => x === "auto") ? "automatic" : "manual for some stages"} · set by the Super Admin.</p>
            {toSend.length === 0 && <p className="empty">All reports sent.</p>}
            {toSend.slice(0, 8).map((r) => (
              <div key={r.visit.id + r.stage} className="report-row">
                <span><b>{r.visit.model}</b><small className="muted"> · {r.visit.customer} · {STAGES[r.stage].short}</small></span>
                <ReportActions visit={r.visit} stage={r.stage} user={user} settings={settings} compact />
              </div>
            ))}
          </section>
        </div>
      </>
    );
  }

  // ---------- Manager / Owner / Super Admin ----------
  const hits = q.trim() ? vehicles.filter((v) => `${v.reg} ${v.jobNo} ${v.customer} ${v.phone}`.toLowerCase().includes(q.toLowerCase())).slice(0, 6) : [];
  const openCases = damages.filter(isOpenCase);
  return (
    <>
      <Greeting user={user} subtitle={role === "manager" ? "Workshop floor" : "Protection overview"} />
      <div className="row-between wrap gap">
        <div className="search" style={{ maxWidth: 520 }}><Search size={16} /><input placeholder="Complaint lookup: registration, job no., customer or phone" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <div className="row gap">
          {isSuperAdmin(user) && <Link to="/settings" className="btn ghost"><Settings size={16} /> Settings</Link>}
          <Link to="/visits/new" className="btn primary"><Plus size={16} /> New visit</Link>
        </div>
      </div>
      {hits.length > 0 && (
        <section className="card">
          {hits.map((v) => (
            <Link key={v.id} to={`/vehicles/${v.id}`} className="report-row">
              <span><b>{v.model}</b> <span className="mono small">{v.reg}</span><small className="muted"> · {v.jobNo} · {v.customer}</small></span>
              <span className="row gap"><StatusBadge vehicle={v} /><span className="btn ghost sm">Open proof</span></span>
            </Link>
          ))}
        </section>
      )}

      <div className="kpi-row">
        {[
          ["Held · new damage", held.length, "/damage", held.length ? "alert" : ""],
          ["Waiting at dock", count("checkin_due") + count("in_transit"), "/vehicles?status=checkin_due"],
          ["In service", count("in_use"), "/vehicles?status=in_use"],
          ["Pickups scheduled", count("reserved"), "/vehicles?status=reserved"],
          ["Out for drop", count("out_for_drop"), "/vehicles?status=out_for_drop"],
          ["Reports not sent", pending.length, null],
        ].map(([label, n, to, tone]) => (
          <button key={label} className={`card kpi ${tone || ""}`} onClick={() => to && navigate(to)}><span>{label}</span><b>{n}</b></button>
        ))}
      </div>

      {openCases.length > 0 && (
        <section className="card">
          <h2><AlertTriangle size={18} /> Decide new damage ({openCases.length})</h2>
          <p className="muted small">The car is held at this stage until you decide. Compare with the previous inspection on the case page.</p>
          {openCases.map((d) => {
            const v = vehicles.find((x) => x.id === d.vehicleId);
            return (
              <Link key={d.id} to={`/damage/${d.id}`} className="report-row">
                <span><b>{d.type} · {d.part}</b><small className="muted"> · {v?.model} {v?.reg} · {d.blame} · found {relative(d.foundAt)}</small></span>
                <span className="btn primary sm">Decide</span>
              </Link>
            );
          })}
        </section>
      )}

      <div className="row-between"><h2>Protection report</h2>
        <div className="seg-choice small">{[7, 30, 90].map((d) => <button key={d} className={days === d ? "on" : ""} onClick={() => setDays(d)}>{d} days</button>)}</div>
      </div>
      <ServiceInsights visits={vehicles} events={events} damages={damages} days={days} />

      {isSuperAdmin(user) && (
        <section className="card">
          <h2><Settings size={18} /> Current settings</h2>
          <div className="settings-mini">
            {Object.keys(STAGES).map((s) => (
              <div key={s}><b>{STAGES[s].short}</b><span>{CAPTURE[settings.capture[s]]}</span><span>{CONFIRM[settings.confirm[s]]}</span><span>Report: {settings.send[s]}</span></div>
            ))}
          </div>
          <p className="muted small">Channel: {CHANNEL[settings.channel]} · {settings.cameras.length} dock cameras. <Link to="/settings">Change →</Link></p>
        </section>
      )}
    </>
  );
}
