// SERVICE STATION mobile screens   (Flutter: service_home_screen.dart, visit_new_screen.dart)
//   Service Advisor  : dock stages (check-in / arrival / delivery) + reports to send
//   Pickup Driver    : pickup / drop at the customer's home or office + reports to send
//   Workshop Manager : held cars to decide, floor status, complaint lookup
//   Owner / Super Admin: protection numbers (pre-existing damage, complaints won, damage we caused)
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Cctv, Smartphone, Plus, Search, ChevronRight, MessageCircle, Building2, Home } from "lucide-react";
import { useScenario, useStore } from "../logic/store.jsx";
import { accessLevel } from "../logic/lifecycle.js";
import { STAGES, myStages, stageFor, pendingReports, settingsOf, whatsappUrl, isSuperAdmin } from "../logic/service.js";
import { isOpenCase } from "../logic/damage.js";
import { inr, pct, relative } from "../logic/format.js";
import { serviceStats } from "../components/service.jsx";
import VehicleImage from "../components/VehicleImage.jsx";
import { AppBar, TabBar, StatusPill, Tile } from "./parts.jsx";

const greet = () => { const h = new Date().getHours(); return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening"; };

function VisitCard({ v, scenario }) {
  const s = stageFor(v);
  return (
    <Link to={`/m/vehicle/${v.id}`} className="m-card m-vehicle">
      <VehicleImage vehicle={v} className="m-thumb" />
      <div className="m-grow">
        <b>{v.model}</b>
        <span className="m-reg">{v.reg} · {v.jobNo}</span>
        <small>{v.customer}{v.address ? ` · ${v.address}` : ""}</small>
      </div>
      <div className="m-right"><StatusPill vehicle={v} scenario={scenario} />{s && <span className="m-next">{STAGES[s].short} <ChevronRight size={14} /></span>}</div>
    </Link>
  );
}

// Reports waiting to be sent (manual mode set by the Super Admin)
function ToSend({ visits, user }) {
  const { state, actions } = useStore();
  const settings = settingsOf(state);
  const mine = myStages(user);
  const list = pendingReports(visits).filter((r) => mine.includes(r.stage)); // only stages this person inspects
  if (!list.length) return null;
  return (
    <>
      <h3 className="m-h">Reports to send <span className="m-count">{list.length}</span></h3>
      {list.slice(0, 6).map((r) => (
        <div key={r.visit.id + r.stage} className="m-card m-line">
          <span className="m-grow"><b>{r.visit.model} · {STAGES[r.stage].short}</b><small>{r.visit.customer} · {r.visit.phone}</small></span>
          <a className="m-btn primary small" href={whatsappUrl(r.visit, r.stage)} target="_blank" rel="noreferrer"
            onClick={() => actions.sendReport(r.visit, r.stage, user, settings.channel)}><MessageCircle size={16} /> Send</a>
        </div>
      ))}
    </>
  );
}

export default function MServiceHome() {
  const { scenario, user, vehicles, events, damages } = useScenario();
  const role = accessLevel(user);
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [days, setDays] = useState(30);
  const live = vehicles.filter((v) => v.status !== "available");
  const count = (st) => vehicles.filter((v) => v.status === st).length;

  // ---------- Advisor / Driver ----------
  if (role === "staff") {
    const stages = myStages(user);
    const queue = live.filter((v) => stages.includes(stageFor(v)));
    return (
      <div className="m-page">
        <header className="m-hero">
          <p>{greet()}</p>
          <h1>{user.name.split(" ")[0]}</h1>
          <small>{user.role} · {scenario.name}</small>
          <div className={`m-stage-grid n${stages.length}`}>
            {stages.map((s) => (
              <Link key={s} to={`/m/select/${s}`} className={`m-action ${STAGES[s].where === "dock" ? "give" : "take"}`}>
                <span className="m-action-icon">{STAGES[s].where === "dock" ? <Cctv size={20} /> : <Smartphone size={20} />}</span>
                <b>{STAGES[s].short}</b><small>{vehicles.filter((v) => stageFor(v) === s).length} waiting</small>
              </Link>
            ))}
          </div>
        </header>
        <div className="m-body">
          <Link to="/m/visit/new" className="m-btn ghost"><Plus size={18} /> New visit</Link>
          <ToSend visits={vehicles} user={user} />
          <h3 className="m-h">Waiting for you <span className="m-count">{queue.length}</span></h3>
          {queue.length === 0 && <p className="m-empty">Nothing waiting.</p>}
          {queue.map((v) => <VisitCard key={v.id} v={v} scenario={scenario} />)}
        </div>
        <TabBar />
      </div>
    );
  }

  const s = serviceStats(vehicles, events, damages, days);
  const hits = q.trim() ? vehicles.filter((v) => `${v.reg} ${v.jobNo} ${v.customer} ${v.phone}`.toLowerCase().includes(q.toLowerCase())).slice(0, 5) : [];
  const open = damages.filter(isOpenCase);

  // ---------- Workshop Manager ----------
  if (role === "manager") {
    return (
      <div className="m-page">
        <header className="m-hero">
          <p>{greet()}</p>
          <h1>{user.name.split(" ")[0]}</h1>
          <small>{user.role} · {scenario.name}</small>
        </header>
        <div className="m-body">
          <div className="m-search"><Search size={16} /><input placeholder="Complaint lookup: reg, job no., phone" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          {hits.map((v) => <VisitCard key={v.id} v={v} scenario={scenario} />)}
          <h3 className="m-h">Needs you</h3>
          <div className="m-tiles">
            <Tile label="Held · new damage" value={count("review")} tone={count("review") ? "red" : ""} note="decide to release" onClick={() => navigate("/m/damage")} />
            <Tile label="Waiting at dock" value={count("checkin_due") + count("in_transit")} note="check-in / arrival" onClick={() => navigate("/m/fleet")} />
            <Tile label="In service" value={count("in_use")} tone="blue" onClick={() => navigate("/m/fleet")} />
            <Tile label="Pickups / drops" value={`${count("reserved")} / ${count("out_for_drop")}`} note="drivers on the road" onClick={() => navigate("/m/fleet")} />
          </div>
          {open.map((d) => {
            const v = vehicles.find((x) => x.id === d.vehicleId);
            return (
              <Link key={d.id} to={`/m/case/${d.id}`} className="m-card m-banner">
                <b>{d.type} · {d.part} — {v?.model}</b>
                <small>{d.blame} · found {relative(d.foundAt)} · decide →</small>
              </Link>
            );
          })}
          <h3 className="m-h">Last 30 days</h3>
          <div className="m-card m-facts">
            <div><span>Inspections</span><b>{s.inspections}</b></div>
            <div><span>Cars arriving with damage</span><b>{pct(s.protectedRate)}</b></div>
            <div><span>Damage caused by us</span><b className={s.ours ? "red" : ""}>{s.ours}</b></div>
            <div><span>Complaints settled with proof</span><b className="green">{s.claimsWon} / {s.claims}</b></div>
          </div>
        </div>
        <TabBar />
      </div>
    );
  }

  // ---------- Owner / Super Admin ----------
  return (
    <div className="m-page">
      <header className="m-hero">
        <p>{user.role} · {scenario.name}</p>
        <h1>Protection</h1>
        <div className="m-bignum">{s.claimsWon} / {s.claims}</div>
        <small>customer damage claims rejected with our photos</small>
        <div className="m-period">{[7, 30, 90].map((d) => <button key={d} className={days === d ? "on" : ""} onClick={() => setDays(d)}>{d} days</button>)}</div>
      </header>
      <div className="m-body">
        <div className="m-tiles">
          <Tile label="Service visits" value={s.visits} note={`${s.pickupVisits} with pickup`} />
          <Tile label="Inspections" value={s.inspections} note={`${pct(s.dockShare)} by dock cameras`} />
          <Tile label="Arrive with damage" value={pct(s.protectedRate)} note={`${s.preCount} marks recorded`} tone="green" />
          <Tile label="Damage by us" value={s.ours} note={inr(s.oursCost)} tone={s.ours ? "red" : ""} onClick={() => navigate("/m/damage?tab=all")} />
        </div>
        <h3 className="m-h">Where our damage happened</h3>
        <div className="m-card">
          {s.byStage.length === 0 && <p className="m-empty">None in this period.</p>}
          {s.byStage.map(([k, n]) => <div key={k} className="m-hbar"><span>{k}</span><i style={{ width: `${(n / s.byStage[0][1]) * 100}%` }} /><b>{n}</b></div>)}
        </div>
        <h3 className="m-h">Inspections by staff</h3>
        <div className="m-card">
          {s.byInspector.slice(0, 5).map(([k, n]) => <div key={k} className="m-hbar"><span>{k}</span><i style={{ width: `${(n / s.byInspector[0][1]) * 100}%` }} /><b>{n}</b></div>)}
        </div>
        <div className="m-card m-facts">
          <div><span>Reports sent to customers</span><b>{s.sent}</b></div>
          <div><span>Waiting to be sent</span><b>{s.pending}</b></div>
        </div>
        {isSuperAdmin(user) && <a href="/settings" className="m-btn ghost">Inspection settings (web)</a>}
      </div>
      <TabBar />
    </div>
  );
}

// New service visit on the phone (job / RO number comes from the dealer software)
export function MVisitNew() {
  const { user } = useScenario();
  const { actions } = useStore();
  const navigate = useNavigate();
  const [f, setF] = useState({ reg: "", jobNo: "", model: "", customer: "", phone: "", mode: "dropoff", address: "" });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const ok = f.reg.trim() && f.jobNo.trim() && f.customer.trim() && (f.mode === "dropoff" || f.address.trim());
  const save = () => {
    const id = actions.addVisit({ ...f, reg: f.reg.toUpperCase(), model: f.model || "Car" }, user);
    navigate(`/m/handover/${id}/${f.mode === "pickup" ? "pickup" : "checkin"}`, { replace: true });
  };
  return (
    <div className="m-page">
      <AppBar title="New visit" sub="Booking stays in the dealer software" back />
      <div className="m-body">
        <div className="m-seg big">
          <button className={f.mode === "dropoff" ? "on" : ""} onClick={() => setF({ ...f, mode: "dropoff" })}><Building2 size={16} /> Drop-off</button>
          <button className={f.mode === "pickup" ? "on" : ""} onClick={() => setF({ ...f, mode: "pickup" })}><Home size={16} /> Home / office pickup</button>
        </div>
        {[["reg", "Registration no. *", "MP09 AB 1234"], ["jobNo", "Job / RO no. *", "RO-24901"], ["model", "Car model", "Hyundai Creta"], ["customer", "Customer name *", ""], ["phone", "Customer phone (WhatsApp)", "98xxxxxxxx"]]
          .map(([k, label, ph]) => <label key={k} className="m-field"><span>{label}</span><input value={f[k]} onChange={set(k)} placeholder={ph} /></label>)}
        {f.mode === "pickup" && <label className="m-field"><span>Pickup address *</span><input value={f.address} onChange={set("address")} placeholder="Office · Vijay Nagar" /></label>}
        <p className="m-hint">{f.mode === "pickup" ? "Pickup (driver) → Arrival (dock) → service → Delivery (dock) → Drop (driver)" : "Check-in (dock) → service → Delivery (dock)"}</p>
      </div>
      <footer className="m-footer"><button className="m-btn primary" disabled={!ok} onClick={save}>Open visit & start inspection</button></footer>
    </div>
  );
}
