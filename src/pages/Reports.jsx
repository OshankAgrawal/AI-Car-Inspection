// Reports: money and usage per vehicle for a chosen period.
// What you see depends on your role (logic/lifecycle.js → accessLevel):
//   owner   → everything incl. investment, ROI, payback
//   manager → operations (no investment / ROI)
//   staff   → only their own handovers
import { useState } from "react";
import { motion } from "motion/react";
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend, CartesianGrid } from "recharts";
import { Download, Lightbulb } from "lucide-react";
import { useScenario } from "../logic/store.jsx";
import { accessLevel } from "../logic/lifecycle.js";
import { vehicleRow, totals, expenseBreakdown, insights, downloadCSV, monthlyTrend } from "../logic/reports.js";
import { inr, pct, date, time } from "../logic/format.js";
import { stagger, item } from "../animations/motion.js";
import { damageStats } from "../logic/damage.js";

const DAY = 86400000;
const PERIODS = [["7d", 7], ["30d", 30], ["90d", 90], ["6 months", 180], ["12 months", 365]];
const toInput = (d) => new Date(d).toISOString().slice(0, 10);

// Table columns: [key, label, format, ownerOnly]
const COLUMNS = [
  ["investment", "Investment", inr, true], ["revenue", "Revenue", inr], ["recovered", "Recovered", inr], ["cost", "Running cost", inr],
  ["net", "Net", inr], ["bookings", "Bookings"], ["utilisation", "Utilisation", pct], ["costPerKm", "₹ / km", (v) => v.toFixed(1)],
  ["incidents", "Incidents"], ["roi", "Annual ROI", pct, true], ["payback", "Payback", pct, true],
];

const Kpi = ({ label, value, note, tone }) => (
  <motion.div className={`card kpi ${tone ? "kpi-" + tone : ""}`} variants={item}>
    <span className="eyebrow">{label}</span>
    <span className="kpi-number">{value}</span>
    {note && <span className="muted small">{note}</span>}
  </motion.div>
);

// Staff view: only their own handovers
function MyWork({ user, events }) {
  const mine = events.filter((e) => e.by === user.name).sort((a, b) => new Date(b.at) - new Date(a.at));
  return (
    <>
      <div className="page-head"><div><p className="eyebrow">My work</p><h1>My handovers</h1></div></div>
      <div className="card">
        {mine.length === 0 && <p className="empty">No handovers recorded by you yet.</p>}
        {mine.map((e) => <p key={e.id} className="report-line"><strong>{e.title}</strong> <span className="muted small">{date(e.at)} · {time(e.at)}</span></p>)}
      </div>
    </>
  );
}

import { ServiceInsights } from "../components/service.jsx";

export default function Reports() {
  const { scenario } = useScenario();
  return scenario.id === "service" ? <ServiceReports /> : <FleetReports />;
}

// Service station: protection report (no fleet finance — the cars belong to customers)
function ServiceReports() {
  const { vehicles, events, damages } = useScenario();
  const [days, setDays] = useState(30);
  return (
    <>
      <p className="eyebrow">Reports</p>
      <div className="row-between"><h1>Inspection & protection report</h1>
        <div className="seg-choice small">{[7, 30, 90].map((d) => <button key={d} className={days === d ? "on" : ""} onClick={() => setDays(d)}>{d} days</button>)}</div>
      </div>
      <ServiceInsights visits={vehicles} events={events} damages={damages} days={days} />
    </>
  );
}

function FleetReports() {
  const { scenario, user, vehicles, bookings, expenses, events, damages } = useScenario();
  const level = accessLevel(user);
  const [from, setFrom] = useState(toInput(Date.now() - 30 * DAY));
  const [to, setTo] = useState(toInput(Date.now()));
  const [category, setCategory] = useState("all");
  const [sortKey, setSortKey] = useState("net");

  const fromDate = new Date(from);
  const toDate = new Date(to + "T23:59:59");
  const shown = vehicles.filter((v) => category === "all" || v.category === category);

  const rows = shown.map((v) => vehicleRow(v, bookings, expenses, events, fromDate, toDate)).sort((a, b) => b[sortKey] - a[sortKey]);
  if (level === "staff") return <MyWork user={user} events={events.filter((e) => vehicles.some((v) => v.id === e.vehicleId))} />;

  const t = totals(rows);
  const breakdown = expenseBreakdown(expenses, new Set(shown.map((v) => v.id)), fromDate, toDate);
  const maxSpend = breakdown[0]?.amount || 1;
  const isOwner = level === "owner";
  const revenueLabel = scenario.id === "hotel" ? "Trip income" : "Revenue";
  const columns = COLUMNS.filter((c) => isOwner || !c[3]);
  const chartData = rows.map((r) => ({ name: r.vehicle.model.split(" ").slice(-2).join(" "), [revenueLabel]: r.revenue + r.recovered, Cost: r.cost }));

  return (
    <motion.div {...stagger}>
      <div className="page-head">
        <div><p className="eyebrow">{isOwner ? "Owner view" : "Operations view"}</p><h1>Reports</h1></div>
        <button className="btn ghost" onClick={() => downloadCSV(rows, `robotronix-report-${from}-to-${to}.csv`)}><Download size={16} /> Download CSV</button>
      </div>

      {/* Filters */}
      <div className="card filters">
        <div className="segmented">
          {PERIODS.map(([label, d]) => (
            <button key={label} className={from === toInput(Date.now() - d * DAY) && to === toInput(Date.now()) ? "on" : ""}
              onClick={() => { setFrom(toInput(Date.now() - d * DAY)); setTo(toInput(Date.now())); }}>{label}</button>
          ))}
        </div>
        <label className="field inline">From <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
        <label className="field inline">To <input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></label>
        <select className="select" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="all">All categories</option>
          {[...new Set(vehicles.map((v) => v.category))].map((c) => <option key={c}>{c}</option>)}
        </select>
      </div>

      {/* Headline numbers */}
      <div className="report-kpis">
        <Kpi label={revenueLabel} value={inr(t.revenue)} note={`${t.bookings} bookings · ${t.km.toLocaleString("en-IN")} km`} />
        <Kpi label="Running cost" value={inr(t.cost)} note={`${inr(t.costPerKm)} per km`} />
        <Kpi label="Net result" value={inr(t.net)} note="revenue + recovered − cost" tone={t.net < 0 ? "red" : ""} />
        <Kpi label="Avg utilisation" value={pct(t.utilisation)} note="share of days vehicles were in use" />
        <Kpi label="Damage recovered" value={inr(t.recovered)} note={`${pct(t.recoveryRate)} of repair cost · ${t.incidents} incidents`} />
        {isOwner && <Kpi label="Fleet investment" value={inr(t.investment)} note={`Annualised ROI ${pct(t.roi)}`} />}
      </div>

      {/* Insights */}
      <motion.div className="card insights" variants={item}>
        <Lightbulb size={18} />
        <ul>{insights(rows, inr).map((x) => <li key={x}>{x}</li>)}</ul>
      </motion.div>

      {/* Month-by-month trend (most useful for 6–12 month periods) */}
      <motion.section className="card trend-card" variants={item}>
        <h2>Monthly {revenueLabel.toLowerCase()} vs cost</h2>
        <ResponsiveContainer width="100%" height={260}>
          <LineChart data={monthlyTrend(bookings, expenses, new Set(shown.map((v) => v.id)), fromDate, toDate)} margin={{ top: 16, right: 16, left: 0, bottom: 0 }}>
            <CartesianGrid stroke="#e3e8ef" vertical={false} />
            <XAxis dataKey="month" tick={{ fill: "#5b6778", fontSize: 12 }} tickLine={false} axisLine={false} />
            <YAxis tickFormatter={(v) => "₹" + Math.round(v / 1000) + "k"} tick={{ fill: "#5b6778", fontSize: 12 }} tickLine={false} axisLine={false} width={60} />
            <Tooltip formatter={(v) => inr(v)} />
            <Legend />
            <Line type="monotone" dataKey="Income" stroke={scenario.accent} strokeWidth={2.5} dot={{ r: 3 }} />
            <Line type="monotone" dataKey="Cost" stroke="#13294b" strokeWidth={2.5} dot={{ r: 3 }} />
          </LineChart>
        </ResponsiveContainer>
      </motion.section>

      <div className="dash-bottom">
        <motion.section className="card" variants={item}>
          <h2>{revenueLabel} vs cost per vehicle</h2>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={chartData} margin={{ top: 16, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="#e3e8ef" vertical={false} />
              <XAxis dataKey="name" tick={{ fill: "#5b6778", fontSize: 11 }} tickLine={false} axisLine={false} interval={0} angle={-20} textAnchor="end" height={50} />
              <YAxis tickFormatter={(v) => "₹" + Math.round(v / 1000) + "k"} tick={{ fill: "#5b6778", fontSize: 12 }} tickLine={false} axisLine={false} width={56} />
              <Tooltip formatter={(v) => inr(v)} />
              <Legend />
              <Bar dataKey={revenueLabel} fill={scenario.accent} radius={[4, 4, 0, 0]} />
              <Bar dataKey="Cost" fill="#13294b" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </motion.section>

        <motion.section className="card" variants={item}>
          <h2>Where the money went</h2>
          <div className="spend-list">
            {breakdown.map((b) => (
              <div key={b.type} className="spend-row">
                <span>{b.type}</span><b>{inr(b.amount)}</b>
                <div className="spend-bar"><span style={{ width: (b.amount / maxSpend) * 100 + "%" }} /></div>
              </div>
            ))}
            {breakdown.length === 0 && <p className="empty">No expenses in this period.</p>}
          </div>
        </motion.section>
      </div>

      {/* Per-vehicle table */}
      <DamageSection damages={damages.filter((d) => shown.some((v) => v.id === d.vehicleId))} vehicles={shown} from={fromDate} to={toDate} />

      <motion.section className="card table-card" variants={item}>
        <h2>Per vehicle <span className="muted small">· click a column to sort</span></h2>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Vehicle</th>
                {columns.map(([key, label]) => <th key={key} className={sortKey === key ? "sorted" : ""} onClick={() => setSortKey(key)}>{label}</th>)}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.vehicle.id}>
                  <td><strong>{r.vehicle.model}</strong><span className="mono small muted">{r.vehicle.reg}</span></td>
                  {columns.map(([key, , format]) => (
                    <td key={key} className={key === "net" && r.net < 0 ? "neg" : ""}>{format ? format(r[key]) : r[key]}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </motion.section>
    </motion.div>
  );
}

// Damage in the selected period: per vehicle and per part (managers and owners)
function DamageSection({ damages, vehicles, from, to }) {
  const s = damageStats(damages, from, to);
  const rows = s.byVehicle.map((g) => ({ ...g, v: vehicles.find((v) => v.id === g.key) })).filter((g) => g.v);
  return (
    <motion.section className="card table-card" variants={item}>
      <div className="row-between wrap">
        <h2>Damage</h2>
        <span className="muted small">{s.count} damages · {inr(s.estimate)} repair value · {inr(s.charged)} recovered ({pct(s.recoveryRate)}) · {s.open + s.disputed} open</span>
      </div>
      <div className="dash-bottom equal" style={{ marginTop: 12 }}>
        <div className="table-wrap">
          <table className="data-table" style={{ minWidth: 0 }}>
            <thead><tr><th>Vehicle</th><th>Damages</th><th>Repair value</th><th>Recovered</th></tr></thead>
            <tbody>{rows.map((g) => (
              <tr key={g.key}><td><strong>{g.v.model}</strong><span className="mono small muted">{g.v.reg}</span></td><td>{g.count}</td><td>{inr(g.estimate)}</td><td>{inr(g.charged)}</td></tr>
            ))}</tbody>
          </table>
          {!rows.length && <p className="empty">No damage in this period.</p>}
        </div>
        <div className="table-wrap">
          <table className="data-table" style={{ minWidth: 0 }}>
            <thead><tr><th>Part</th><th>Damages</th><th>Repair value</th></tr></thead>
            <tbody>{s.byPart.slice(0, 10).map((g) => <tr key={g.key}><td>{g.key}</td><td>{g.count}</td><td>{inr(g.estimate)}</td></tr>)}</tbody>
          </table>
        </div>
      </div>
    </motion.section>
  );
}
