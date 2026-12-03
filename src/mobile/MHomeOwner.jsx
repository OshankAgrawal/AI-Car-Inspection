// OWNER home ("Overview") — Owner / General Manager   (Flutter: owner_home_screen.dart)
// What matters most: is the business making money, are vehicles used, what does damage cost and how much is recovered.
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { TrendingUp, TrendingDown } from "lucide-react";
import { useScenario } from "../logic/store.jsx";
import { statusOf } from "../logic/lifecycle.js";
import { vehicleRow, totals, monthlyTrend } from "../logic/reports.js";
import { damageStats } from "../logic/damage.js";
import { inr, pct } from "../logic/format.js";
import { TabBar, Tile } from "./parts.jsx";

const DAY = 86400000;
const short = (n) => (Math.abs(n) >= 100000 ? "₹" + (n / 100000).toFixed(1) + "L" : Math.abs(n) >= 1000 ? "₹" + Math.round(n / 1000) + "k" : inr(n));

export default function MHomeOwner() {
  const { scenario, user, vehicles, bookings, expenses, events, damages } = useScenario();
  const navigate = useNavigate();
  const [days, setDays] = useState(30);
  const now = new Date();
  const rowsFor = (a, b) => vehicles.map((v) => vehicleRow(v, bookings, expenses, events, new Date(now - a * DAY), new Date(now - b * DAY)));
  const rows = rowsFor(days, 0);
  const t = totals(rows);
  const prev = totals(rowsFor(days * 2, days));
  const change = prev.net ? ((t.net - prev.net) / Math.abs(prev.net)) * 100 : 0;
  const ds = damageStats(damages, new Date(now - Math.max(days, 90) * DAY), now);
  const worst = ds.byVehicle[0] && vehicles.find((v) => v.id === ds.byVehicle[0].key);
  const ranked = [...rows].sort((a, b) => b.net - a.net);
  const trend = monthlyTrend(bookings, expenses, new Set(vehicles.map((v) => v.id)), new Date(now - 180 * DAY), now);
  const max = Math.max(...trend.map((m) => Math.max(m.Income, m.Cost)), 1);
  const overdue = vehicles.filter((v) => statusOf(v) === "overdue").length;
  const income = scenario.id === "hotel" ? "Trip income" : "Revenue";

  return (
    <div className="m-page">
      <header className="m-hero">
        <p>{user.role} · {scenario.name}</p>
        <h1>Net profit</h1>
        <div className="m-bignum">{inr(t.net)}</div>
        <small className={`m-change ${change >= 0 ? "up" : "down"}`}>
          {change >= 0 ? <TrendingUp size={14} /> : <TrendingDown size={14} />} {pct(Math.abs(change))} vs previous {days} days
        </small>
        <div className="m-period">
          {[7, 30, 90].map((d) => <button key={d} className={days === d ? "on" : ""} onClick={() => setDays(d)}>{d} days</button>)}
        </div>
      </header>

      <div className="m-body">
        <div className="m-tiles">
          <Tile label={income} value={short(t.revenue)} note={`${t.bookings} bookings`} />
          <Tile label="Running cost" value={short(t.cost)} note="service, repair, fuel" />
          <Tile label="Utilisation" value={pct(t.utilisation)} note="days on hire" tone={t.utilisation < 50 ? "amber" : "green"} />
          <Tile label="Annual ROI" value={pct(t.roi)} note="on purchase cost" tone={t.roi < 0 ? "red" : "green"} />
        </div>

        {(ds.open + ds.disputed + overdue) > 0 && (
          <div className="m-card m-banner" onClick={() => navigate("/m/damage")} role="button">
            <b>Needs attention</b>
            <small>{ds.open} damage to decide · {ds.disputed} disputes · {overdue} overdue returns →</small>
          </div>
        )}

        <h3 className="m-h">Damage &amp; recovery <small className="muted">· {Math.max(days, 90)} days</small></h3>
        <Link to="/m/damage?tab=insights" className="m-card m-facts">
          <div className="m-recovery">
            <span><b>{short(ds.estimate)}</b><small>repair value</small></span>
            <span><b className="green">{short(ds.charged)}</b><small>recovered</small></span>
            <span><b>{pct(ds.recoveryRate)}</b><small>recovery rate</small></span>
          </div>
          <div className="m-bar"><i style={{ width: `${ds.recoveryRate}%` }} /></div>
          <div><span>Open liability</span><b className={ds.openValue ? "red" : ""}>{inr(ds.openValue)}</b></div>
          <div><span>Damage cases</span><b>{ds.count}</b></div>
          {ds.byPart[0] && <div><span>Most damaged part</span><b>{ds.byPart[0].key}</b></div>}
          {worst && <div><span>Most damaged vehicle</span><b>{worst.model}</b></div>}
        </Link>

        <h3 className="m-h">Income vs cost <small className="muted">· 6 months</small></h3>
        <div className="m-card">
          <div className="m-chart">
            {trend.map((m) => (
              <div key={m.month}>
                <span className="bars"><i className="in" style={{ height: `${(m.Income / max) * 100}%` }} /><i className="out" style={{ height: `${(m.Cost / max) * 100}%` }} /></span>
                <small>{m.month.split(" ")[0]}</small>
              </div>
            ))}
          </div>
          <div className="m-legend"><span><i style={{ background: "var(--accent)" }} />Income</span><span><i style={{ background: "#c4cbd6" }} />Cost</span></div>
        </div>

        <h3 className="m-h">Vehicles by profit <small className="muted">· {days} days</small></h3>
        <div className="m-card">
          {[...ranked.slice(0, 3), ...ranked.slice(-2)].filter((r, i, a) => a.indexOf(r) === i).map((r, i) => (
            <Link key={r.vehicle.id} to={`/m/vehicle/${r.vehicle.id}`} className="m-line">
              <span className={`m-rank ${r.net < 0 ? "neg" : ""}`}>{i < 3 ? i + 1 : "↓"}</span>
              <span className="m-grow"><b>{r.vehicle.model}</b><small>{pct(r.utilisation)} used · {r.bookings} bookings</small></span>
              <b className={r.net < 0 ? "red" : "green"}>{short(r.net)}</b>
            </Link>
          ))}
        </div>
        <p className="m-hint center">Full reports and CSV export are on the web dashboard.</p>
      </div>
      <TabBar />
    </div>
  );
}
