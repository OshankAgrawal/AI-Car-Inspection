// OWNER / GENERAL MANAGER — "Is my fleet making money, and which vehicles are pulling their weight?"
// Last 30 days vs the 30 days before, 12-month trend, best and worst vehicles.
import { motion } from "motion/react";
import { Link } from "react-router-dom";
import { Lightbulb, TrendingUp, TrendingDown } from "lucide-react";
import { useScenario } from "../../logic/store.jsx";
import { vehicleRow, totals, monthlyTrend, insights } from "../../logic/reports.js";
import { inr, pct } from "../../logic/format.js";
import { Greeting, Hero, Kpi, TrendChart, Attention } from "./parts.jsx";
import { item } from "../../animations/motion.js";
import { damageStats } from "../../logic/damage.js";

const DAY = 86400000;

export default function OwnerDashboard() {
  const { scenario, user, vehicles, bookings, expenses, events, damages } = useScenario();
  const ds = damageStats(damages, new Date(Date.now() - 90 * 86400000), new Date());
  const worst = ds.byVehicle[0] && vehicles.find((v) => v.id === ds.byVehicle[0].key);
  const now = new Date();
  const rowsFor = (fromDaysAgo, toDaysAgo) =>
    vehicles.map((v) => vehicleRow(v, bookings, expenses, events, new Date(now - fromDaysAgo * DAY), new Date(now - toDaysAgo * DAY)));

  const rows = rowsFor(30, 0);
  const t = totals(rows);
  const before = totals(rowsFor(60, 30));
  const change = before.net ? ((t.net - before.net) / Math.abs(before.net)) * 100 : 0;
  const ids = new Set(vehicles.map((v) => v.id));
  const trend = monthlyTrend(bookings, expenses, ids, new Date(now - 365 * DAY), now);
  const ranked = [...rows].sort((a, b) => b.net - a.net);
  const maxNet = Math.max(...ranked.map((r) => Math.abs(r.net)), 1);
  const income = scenario.id === "hotel" ? "Trip income" : "Revenue";

  return (
    <>
      <Greeting user={user} subtitle="Business overview · last 30 days" />

      <div className="dash-top">
        <Hero label="Net profit · last 30 days" value={t.net} format="inr">
          <p className={`hero-change ${change >= 0 ? "up" : "down"}`}>
            {change >= 0 ? <TrendingUp size={16} /> : <TrendingDown size={16} />} {Math.abs(Math.round(change))}% vs previous 30 days
          </p>
        </Hero>
        <Kpi label={income} value={t.revenue} format="inr" note={`${t.bookings} ${scenario.id === "hotel" ? "trips" : "bookings"}`} to="/reports" />
        <Kpi label="Fleet utilisation" value={t.utilisation} format="pct" note="avg share of days in use" to="/reports" />
        <Kpi label="Annual ROI" value={t.roi} format="pct" note={`on ${inr(t.investment)} invested`} to="/reports" />
      </div>

      <div className="dash-bottom">
        <TrendChart title={`${income} vs cost · 12 months`} note="Month by month — the ground reality" data={trend} xKey="month" format="inr"
          lines={[{ key: "Income", color: scenario.accent }, { key: "Cost", color: "#13294b" }]} />

        <motion.section className="card" variants={item}>
          <h2>Vehicle performance</h2>
          <p className="muted small">Net result, last 30 days</p>
          <div className="perf-list">
            {[...ranked.slice(0, 3), ...ranked.slice(-2)].map((r, i) => (
              <Link key={r.vehicle.id} to={`/vehicles/${r.vehicle.id}`} className="perf-row">
                <span className="perf-name">{i < 3 ? "▲" : "▼"} {r.vehicle.model}</span>
                <b className={r.net < 0 ? "neg" : ""}>{inr(r.net)}</b>
                <div className={`perf-bar ${r.net < 0 ? "neg" : ""}`}><span style={{ width: (Math.abs(r.net) / maxNet) * 100 + "%" }} /></div>
              </Link>
            ))}
          </div>
          <Link to="/reports" className="small link">Open full report →</Link>
        </motion.section>
      </div>

      <div className="dash-bottom">
        <motion.div className="card insights" variants={item}>
          <Lightbulb size={18} />
          <ul>
            {insights(rows, inr).map((x) => <li key={x}>{x}</li>)}
            <li>Damage recovered: {inr(t.recovered)} ({pct(t.recoveryRate)} of repair cost) across {t.incidents} incidents.</li>
          </ul>
        </motion.div>
        <motion.section className="card" variants={item}>
          <h2>Damage & recovery · 90 days</h2>
          <p className="muted small">How much damage costs you, and how much you get back</p>
          <dl className="facts money-facts">
            <div><dt>Damages</dt><dd>{ds.count}</dd></div>
            <div><dt>Repair value</dt><dd>{inr(ds.estimate)}</dd></div>
            <div><dt>Recovered</dt><dd>{inr(ds.charged)}</dd></div>
            <div><dt>Recovery rate</dt><dd>{pct(ds.recoveryRate)}</dd></div>
          </dl>
          <div className="spend-bar big"><span style={{ width: Math.min(100, ds.recoveryRate) + "%" }} /></div>
          <p className="small">{ds.open + ds.disputed} case(s) open worth {inr(ds.openValue)}{worst ? ` · most damage: ${worst.model} (${ds.byVehicle[0].count})` : ""}{ds.byPart[0] ? ` · most hit part: ${ds.byPart[0].key}` : ""}</p>
          <Link to="/damage?tab=insights" className="small link">Damage insights →</Link>
        </motion.section>
      </div>

      <div className="dash-bottom">
        <Attention vehicles={vehicles} />
      </div>
    </>
  );
}
