// BRANCH / TRANSPORT MANAGER — "What has to happen today, and what is stuck?"
import HandoverChoice from "../HandoverChoice.jsx";
// Today's pickups & returns, fleet status, last 7 days, this month's spend.
import { motion } from "motion/react";
import { Link } from "react-router-dom";
import { ArrowRightLeft, CheckCircle2 } from "lucide-react";
import { useScenario } from "../../logic/store.jsx";
import { statusOf } from "../../logic/lifecycle.js";
import { expenseBreakdown } from "../../logic/reports.js";
import { inr, relative } from "../../logic/format.js";
import { Greeting, Hero, Kpi, TrendChart, Attention } from "./parts.jsx";
import { Plate } from "../ui.jsx";
import { DamageRow } from "../damage.jsx";
import { damageStats } from "../../logic/damage.js";
import { item } from "../../animations/motion.js";

const count = (vs, s) => vs.filter((v) => statusOf(v) === s).length;

export default function ManagerDashboard() {
  const { scenario, user, vehicles, expenses, data, damages } = useScenario();
  const ds = damageStats(damages);
  const cases = damages.filter((d) => d.status === "open" || d.status === "disputed").sort((a, b) => new Date(a.foundAt) - new Date(b.foundAt));
  const endOfToday = new Date(); endOfToday.setHours(23, 59, 59);
  const monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0, 0, 0);

  // Today's schedule: reserved cars go out, cars due back by tonight come in
  const pickups = vehicles.filter((v) => v.status === "reserved").map((v) => ({ v, type: "Pickup" }));
  const returns = vehicles.filter((v) => v.status === "in_use" && v.dueAt && new Date(v.dueAt) <= endOfToday).map((v) => ({ v, type: "Return" }));
  const schedule = [...returns, ...pickups];

  const spend = expenseBreakdown(expenses, new Set(vehicles.map((v) => v.id)), monthStart, new Date());
  const spendTotal = spend.reduce((t, s) => t + s.amount, 0);
  const days = [...Array(7)].map((_, i) => new Date(Date.now() - (6 - i) * 86400000).toLocaleDateString("en-IN", { weekday: "short" }));

  return (
    <>
      <Greeting user={user} subtitle="Today's operations" />
      <HandoverChoice />

      <div className="dash-top">
        <Hero label="Handovers due today" value={schedule.length} note={`${pickups.length} pickups · ${returns.length} returns`} />
        <Kpi label="Ready to go" value={count(vehicles, "available")} note="free right now" to="/vehicles?status=available" />
        <Kpi label="Overdue returns" value={count(vehicles, "overdue")} note="call the customer" tone="red" to="/vehicles?status=overdue" />
        <Kpi label="Damage to decide" value={ds.open + ds.disputed} note={`${ds.disputed} disputed · ${inr(ds.openValue)} pending`} tone="amber" to="/damage" />
      </div>

      <div className="dash-bottom">
        <motion.section className="card" variants={item}>
          <h2>Today's schedule</h2>
          {schedule.length === 0 && <p className="empty"><CheckCircle2 size={18} /> Nothing scheduled for today.</p>}
          {schedule.map(({ v, type }) => (
            <Link key={v.id} to={`/vehicles/${v.id}`} className="attention-row">
              <div>
                <strong><ArrowRightLeft size={14} /> {type} · {v.model}</strong>
                <Plate reg={v.reg} />
              </div>
              <div className="attention-right">
                <span className="small">{v.customer}</span>
                <span className={`small ${statusOf(v) === "overdue" ? "neg" : "muted"}`}>
                  {type === "Return" ? `due ${relative(v.dueAt)}` : v.info?.Pickup || v.info?.Trip || "today"}
                </span>
              </div>
            </Link>
          ))}
        </motion.section>
        <Attention vehicles={vehicles} title="Stuck or at risk" />
      </div>

      <motion.section className="card" variants={item}>
        <div className="row-between wrap">
          <h2>Damage cases</h2>
          <span className="muted small">{ds.inRepair} in workshop{ds.oldestOpen ? ` · oldest waiting ${relative(ds.oldestOpen.foundAt)}` : ""}</span>
        </div>
        {cases.length === 0 && <p className="empty"><CheckCircle2 size={18} /> No damage waiting for a decision.</p>}
        <div className="damage-list">{cases.slice(0, 5).map((d) => <DamageRow key={d.id} d={d} vehicle={vehicles.find((v) => v.id === d.vehicleId)} showVehicle />)}</div>
        <Link to="/damage" className="small link">Open Damage →</Link>
      </motion.section>

      <div className="dash-bottom">
        <TrendChart title={scenario.dashboard.chart.title} note="Last 7 days" data={data.trend.map((value, i) => ({ day: days[i], value }))}
          xKey="day" format={scenario.dashboard.chart.format} lines={[{ key: "value", color: scenario.accent }]} area />

        <motion.section className="card" variants={item}>
          <h2>Spend this month</h2>
          <p className="muted small">{inr(spendTotal)} so far · updated as expenses are added</p>
          <div className="spend-list">
            {spend.map((s) => (
              <div key={s.type} className="spend-row">
                <span>{s.type}</span><b>{inr(s.amount)}</b>
                <div className="spend-bar"><span style={{ width: (s.amount / (spend[0]?.amount || 1)) * 100 + "%" }} /></div>
              </div>
            ))}
          </div>
        </motion.section>
      </div>
    </>
  );
}
