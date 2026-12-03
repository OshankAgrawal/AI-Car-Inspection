// =========================================================
// DAMAGE CENTRE — one place for every damage, from detection to closure.
//   Staff    : what is waiting for a manager + what I reported (read-only)
//   Managers : review queue, disputes, workshop, full register, record new damage, insights
//   Owners   : the same + money (recovery, open liability) in Insights
// One damage's full case (evidence, decision, history) is on /damage/:id
// =========================================================
import { useState } from "react";
import { motion } from "motion/react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { CheckCircle2, Plus, Search } from "lucide-react";
import { useScenario, useStore } from "../logic/store.jsx";
import { accessLevel } from "../logic/lifecycle.js";
import { damageStats, DAMAGE_STATUS } from "../logic/damage.js";
import { inr, pct, relative } from "../logic/format.js";
import { DamageRow, DamageForm } from "../components/damage.jsx";
import DamageMap from "../components/DamageMap.jsx";
import VehicleImage from "../components/VehicleImage.jsx";
import { Plate } from "../components/ui.jsx";
import { Kpi } from "../components/dashboards/parts.jsx";
import { stagger, item } from "../animations/motion.js";

const DAY = 86400000;
const byNewest = (a, b) => new Date(b.foundAt) - new Date(a.foundAt);

export default function Damage() {
  const { user, vehicles, damages } = useScenario();
  const level = accessLevel(user);
  const [params, setParams] = useSearchParams();
  const vehicleOf = (id) => vehicles.find((v) => v.id === id);

  const open = damages.filter((d) => d.status === "open");
  const disputed = damages.filter((d) => d.status === "disputed");
  const repair = damages.filter((d) => d.status === "repair");
  const mine = damages.filter((d) => d.foundBy === user.name);

  const tabs = level === "staff"
    ? [["review", `Waiting for manager (${open.length})`], ["mine", `Reported by me (${mine.length})`]]
    : [["review", `To review (${open.length})`], ["disputes", `Disputes (${disputed.length})`], ["repair", `In repair (${repair.length})`],
       ["all", "All damage"], ["insights", "Insights"]];
  const tab = params.get("tab") || "review";
  const setTab = (t) => setParams({ tab: t });

  return (
    <>
      <div className="page-head">
        <div>
          <p className="eyebrow">{open.length + disputed.length} need a decision · {repair.length} in workshop</p>
          <h1>Damage</h1>
        </div>
        {level !== "staff" && <button className="btn primary" onClick={() => setTab("record")}><Plus size={16} /> Record damage</button>}
      </div>

      <div className="chips">
        {tabs.map(([k, label]) => <button key={k} className={`chip ${tab === k ? "on" : ""}`} onClick={() => setTab(k)}>{label}</button>)}
      </div>

      {tab === "review" && <ReviewQueue list={open} vehicleOf={vehicleOf} all={damages} readOnly={level === "staff"} />}
      {tab === "disputes" && <CaseList list={disputed} vehicleOf={vehicleOf} empty="No disputes. Customers accepted every charge." hint="Customer disagrees with a charge. Re-check the before / after evidence, then uphold or refund." />}
      {tab === "repair" && <CaseList list={repair} vehicleOf={vehicleOf} empty="Nothing in the workshop." hint="Mark each repair done with the actual cost — it is added to the vehicle's expenses." />}
      {tab === "mine" && <CaseList list={[...mine].sort(byNewest)} vehicleOf={vehicleOf} empty="You have not reported any damage yet." money={false} />}
      {tab === "all" && <Register damages={damages} vehicleOf={vehicleOf} />}
      {tab === "insights" && <Insights damages={damages} vehicleOf={vehicleOf} owner={level === "owner"} />}
      {tab === "record" && <RecordDamage vehicles={vehicles} onDone={() => setTab("review")} />}
    </>
  );
}

// Open damage grouped by vehicle — the manager's work queue
function ReviewQueue({ list, vehicleOf, all, readOnly }) {
  const ids = [...new Set(list.sort(byNewest).map((d) => d.vehicleId))];
  if (!ids.length) return <p className="empty"><CheckCircle2 size={18} /> No damage waiting for review.</p>;
  return (
    <motion.div className="review-list" {...stagger}>
      {ids.map((id) => {
        const v = vehicleOf(id);
        const mineOpen = list.filter((d) => d.vehicleId === id);
        if (!v) return null;
        return (
          <motion.article key={id} className="card review" variants={item}>
            <div>
              <VehicleImage vehicle={v} className="review-img" />
              <DamageMap vehicle={v} damages={all.filter((d) => d.vehicleId === id)} compact />
            </div>
            <div className="review-body">
              <Link to={`/vehicles/${v.id}`}><h3>{v.model}</h3></Link>
              <div className="row gap wrap"><Plate reg={v.reg} />
                <span className="muted small">{mineOpen[0].customer ? `Last customer: ${mineOpen[0].customer}` : "Found outside a trip"} · found {relative(mineOpen[0].foundAt)} by {mineOpen[0].foundBy}</span>
              </div>
              <div className="damage-list">{mineOpen.map((d) => <DamageRow key={d.id} d={d} />)}</div>
              <p className="muted small">{readOnly ? "Waiting for a manager's decision." : "Open each damage to see before / after evidence and decide."}</p>
              {!readOnly && <Link className="btn primary sm" to={`/damage/${mineOpen[0].id}`}>Review {mineOpen.length > 1 ? `${mineOpen.length} damages` : "damage"} →</Link>}
            </div>
          </motion.article>
        );
      })}
    </motion.div>
  );
}

function CaseList({ list, vehicleOf, empty, hint, money = true }) {
  return (
    <section className="card">
      {hint && <p className="muted small">{hint}</p>}
      {list.length === 0 && <p className="empty"><CheckCircle2 size={18} /> {empty}</p>}
      <div className="damage-list">{list.map((d) => <DamageRow key={d.id} d={d} vehicle={vehicleOf(d.vehicleId)} showVehicle showMoney={money} />)}</div>
    </section>
  );
}

// Full register with filters
function Register({ damages, vehicleOf }) {
  const [status, setStatus] = useState("all");
  const [q, setQ] = useState("");
  const [onCarOnly, setOnCarOnly] = useState(false);
  const text = q.toLowerCase();
  const list = damages
    .filter((d) => status === "all" || d.status === status)
    .filter((d) => !onCarOnly || !["repaired", "rejected"].includes(d.status))
    .filter((d) => !text || [d.part, d.type, d.customer, d.foundBy, vehicleOf(d.vehicleId)?.model, vehicleOf(d.vehicleId)?.reg].join(" ").toLowerCase().includes(text))
    .sort(byNewest);
  return (
    <section className="card">
      <div className="filters flat">
        <label className="search"><Search size={16} /><input placeholder="Vehicle, reg, part, customer, staff…" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="all">All statuses</option>
          {Object.entries(DAMAGE_STATUS).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
        </select>
        <label className="row gap small"><input type="checkbox" checked={onCarOnly} onChange={(e) => setOnCarOnly(e.target.checked)} /> Still on vehicle</label>
        <span className="muted small">{list.length} records</span>
      </div>
      <div className="damage-list">{list.slice(0, 200).map((d) => <DamageRow key={d.id} d={d} vehicle={vehicleOf(d.vehicleId)} showVehicle />)}</div>
    </section>
  );
}

// Manager records damage found outside a handover
function RecordDamage({ vehicles, onDone }) {
  const { user } = useScenario();
  const { actions } = useStore();
  const navigate = useNavigate();
  const usable = vehicles.filter((v) => v.status !== "retired");
  const [vehicleId, setVehicleId] = useState(usable[0]?.id);
  const vehicle = usable.find((v) => v.id === vehicleId);
  return (
    <section className="card">
      <h2>Record damage</h2>
      <p className="muted small">For damage found outside a handover — yard check, cleaning, or reported by a customer. The vehicle goes to Damage review if it is available.</p>
      <label className="field"><span>Vehicle</span>
        <select value={vehicleId} onChange={(e) => setVehicleId(e.target.value)}>{usable.map((v) => <option key={v.id} value={v.id}>{v.model} · {v.reg}</option>)}</select></label>
      {vehicle && <DamageForm key={vehicleId} vehicle={vehicle} showMoney saveLabel="Record damage" onCancel={onDone}
        onSave={(f) => navigate(`/damage/${actions.addDamage({ ...f, vehicleId, customer: vehicle.customer || null }, user)}`)} />}
    </section>
  );
}

// Patterns: where damage happens, on which vehicles, after which customers / staff, and the money
function Insights({ damages, vehicleOf, owner }) {
  const [days, setDays] = useState(90);
  const s = damageStats(damages, new Date(Date.now() - days * DAY), new Date());
  const topVehicles = s.byVehicle.slice(0, 5).map((g) => ({ ...g, v: vehicleOf(g.key) }));
  const repeat = s.byCustomer.filter((g) => g.count > 1).slice(0, 5);
  const maxPart = Math.max(1, ...s.byPart.map((g) => g.count));
  const months = [...Array(6)].map((_, i) => {
    const start = new Date(); start.setDate(1); start.setMonth(start.getMonth() - (5 - i)); start.setHours(0, 0, 0, 0);
    const end = new Date(start.getFullYear(), start.getMonth() + 1, 1);
    const m = damages.filter((d) => d.status !== "rejected" && new Date(d.foundAt) >= start && new Date(d.foundAt) < end);
    return { month: start.toLocaleDateString("en-IN", { month: "short" }), Damages: m.length, Recovered: m.reduce((t, d) => t + (d.charge || 0), 0) };
  });

  return (
    <>
      <div className="chips">
        {[30, 90, 365].map((d) => <button key={d} className={`chip ${days === d ? "on" : ""}`} onClick={() => setDays(d)}>Last {d} days</button>)}
      </div>
      <div className="kpi-row">
        <Kpi label="Damages found" value={s.count} note={`${pct(s.chargeableShare)} during a customer trip`} />
        <Kpi label="Repair value" value={s.estimate} format="inr" note="estimated cost of damage" />
        <Kpi label="Recovered" value={s.charged} format="inr" note={`${pct(s.recoveryRate)} of repair value`} />
        <Kpi label="Waiting / disputed" value={s.open + s.disputed} note={`${inr(s.openValue)} not yet decided`} tone="amber" />
        <Kpi label="Avg days to close" value={s.avgDays} note={`AI / staff mistakes: ${pct(s.rejectedRate)}`} />
      </div>

      <div className="dash-bottom equal">
        <section className="card">
          <h2>Most damaged parts</h2>
          <p className="muted small">Where to brief customers and staff, and what to check first at returns</p>
          <div className="spend-list">
            {s.byPart.slice(0, 7).map((g) => (
              <div key={g.key} className="spend-row"><span>{g.key}</span><b>{g.count} · {inr(g.estimate)}</b>
                <div className="spend-bar"><span style={{ width: (g.count / maxPart) * 100 + "%" }} /></div></div>
            ))}
            {!s.byPart.length && <p className="empty">No damage in this period.</p>}
          </div>
        </section>
        <section className="card chart-card">
          <h2>Damage per month</h2>
          <p className="muted small">Count of damages and money recovered · last 6 months</p>
          <ResponsiveContainer width="100%" height={230}>
            <BarChart data={months} margin={{ top: 16, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="#e3e8ef" vertical={false} />
              <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fill: "#5b6778", fontSize: 12 }} />
              <YAxis yAxisId="l" tickLine={false} axisLine={false} width={30} tick={{ fill: "#5b6778", fontSize: 12 }} allowDecimals={false} />
              {owner && <YAxis yAxisId="r" orientation="right" tickLine={false} axisLine={false} width={50} tick={{ fill: "#5b6778", fontSize: 12 }} tickFormatter={(v) => "₹" + Math.round(v / 1000) + "k"} />}
              <Tooltip formatter={(v, n) => (n === "Recovered" ? inr(v) : v)} />
              <Bar yAxisId="l" dataKey="Damages" fill="var(--accent)" radius={[4, 4, 0, 0]} />
              {owner && <Bar yAxisId="r" dataKey="Recovered" fill="#13294b" radius={[4, 4, 0, 0]} />}
            </BarChart>
          </ResponsiveContainer>
        </section>
      </div>

      <div className="dash-bottom equal three">
        <section className="card">
          <h2>Vehicles with most damage</h2>
          {topVehicles.map((g) => g.v && (
            <Link key={g.key} to={`/vehicles/${g.key}`} className="report-line"><span>{g.v.model} <span className="mono small muted">{g.v.reg}</span></span><b>{g.count}</b><span className="mono small">{inr(g.estimate)}</span></Link>
          ))}
        </section>
        <section className="card">
          <h2>Repeat customers</h2>
          <p className="muted small">More than one damage in this period</p>
          {repeat.length ? repeat.map((g) => <p key={g.key} className="report-line"><span>{g.key}</span><b>{g.count}</b><span className="mono small">{inr(g.charged)} paid</span></p>)
            : <p className="empty">No repeat customers.</p>}
        </section>
        <section className="card">
          <h2>Damage after pickup by</h2>
          <p className="muted small">Who did the pickup check — a high count can mean damage was missed at pickup</p>
          {s.byStaff.slice(0, 5).map((g) => <p key={g.key} className="report-line"><span>{g.key}</span><b>{g.count}</b><span /></p>)}
        </section>
      </div>
    </>
  );
}

