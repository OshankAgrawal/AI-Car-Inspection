// COUNTER STAFF / CHAUFFEUR — "What do I need to do next?"
// A task list with one-tap buttons that open the handover wizard. No money shown.
import { motion } from "motion/react";
import { Link } from "react-router-dom";
import { Camera, CheckCircle2, Car } from "lucide-react";
import { useScenario } from "../../logic/store.jsx";
import { statusOf } from "../../logic/lifecycle.js";
import { relative } from "../../logic/format.js";
import { Greeting, Hero, Kpi } from "./parts.jsx";
import { Plate, StatusBadge } from "../ui.jsx";
import { DamageRow } from "../damage.jsx";
import VehicleImage from "../VehicleImage.jsx";
import HandoverChoice from "../HandoverChoice.jsx";
import { item } from "../../animations/motion.js";

// One task card: vehicle photo, who it's for, and the button that starts the handover
const Task = ({ v, type }) => (
  <motion.div className={`card task ${statusOf(v) === "overdue" ? "late" : ""}`} variants={item}>
    <VehicleImage vehicle={v} className="task-img" />
    <div className="task-body">
      <strong>{v.model}</strong>
      <Plate reg={v.reg} />
      <span className="small muted">{v.customer || "—"}{v.dueAt ? ` · due ${relative(v.dueAt)}` : ""}</span>
    </div>
    <Link to={`/handover/${v.id}/${type}`} className="btn primary sm"><Camera size={14} /> {type === "pickup" ? "Hand over" : "Receive"}</Link>
  </motion.div>
);

export default function StaffDashboard() {
  const { user, vehicles, events, damages } = useScenario();
  const myDamage = damages.filter((d) => d.foundBy === user.name).sort((a, b) => new Date(b.foundAt) - new Date(a.foundAt));
  const today = new Date(); today.setHours(0, 0, 0);
  const weekAgo = new Date(Date.now() - 7 * 86400000);

  const pickups = vehicles.filter((v) => v.status === "reserved");
  const returns = vehicles.filter((v) => v.status === "in_use").sort((a, b) => new Date(a.dueAt) - new Date(b.dueAt));
  const mine = events.filter((e) => e.by === user.name && e.title.includes("handover sealed"));
  const ready = vehicles.filter((v) => v.status === "available");

  return (
    <>
      <Greeting user={user} subtitle="Your tasks" />
      <HandoverChoice />

      <div className="dash-top">
        <Hero label="Tasks waiting for you" value={pickups.length + returns.length} note={`${pickups.length} to hand over · ${returns.length} to receive`} />
        <Kpi label="My handovers today" value={mine.filter((e) => new Date(e.at) >= today).length} note="sealed by you" />
        <Kpi label="Damage I reported" value={myDamage.filter((d) => new Date(d.foundAt) >= weekAgo).length} note={`this week · ${myDamage.filter((d) => d.status === "open").length} waiting for manager`} to="/damage?tab=mine" />
        <Kpi label="Ready to go" value={ready.length} note="clean & inspected" to="/vehicles?status=available" />
      </div>

      <div className="dash-bottom equal">
        <section>
          <h2 className="task-title">To hand over ({pickups.length})</h2>
          <motion.div className="task-list" initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.06 } } }}>
            {pickups.length === 0 && <p className="empty"><CheckCircle2 size={18} /> Nothing waiting to be handed over.</p>}
            {pickups.map((v) => <Task key={v.id} v={v} type="pickup" />)}
          </motion.div>
        </section>
        <section>
          <h2 className="task-title">To receive back ({returns.length})</h2>
          <motion.div className="task-list" initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.06 } } }}>
            {returns.length === 0 && <p className="empty"><CheckCircle2 size={18} /> No vehicle is out.</p>}
            {returns.map((v) => <Task key={v.id} v={v} type="return" />)}
          </motion.div>
        </section>
      </div>

      <motion.section className="card" variants={item}>
        <h2>Damage I reported</h2>
        <p className="muted small">Record every mark at pickup — if it is on record, the customer cannot be blamed and you are covered.</p>
        {myDamage.length === 0 && <p className="empty"><CheckCircle2 size={18} /> Nothing reported yet.</p>}
        <div className="damage-list">{myDamage.slice(0, 4).map((d) => <DamageRow key={d.id} d={d} vehicle={vehicles.find((v) => v.id === d.vehicleId)} showVehicle showMoney={false} />)}</div>
      </motion.section>

      <motion.section className="card" variants={item}>
        <h2><Car size={18} /> Ready to go</h2>
        <div className="ready-list">
          {ready.map((v) => <Link key={v.id} to={`/vehicles/${v.id}`} className="ready-chip">{v.model} <StatusBadge vehicle={v} /></Link>)}
        </div>
      </motion.section>
    </>
  );
}
