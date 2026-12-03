// Damage tab — depends on the role   (Flutter: damage_screen.dart)
//   staff          : damage I reported and what happened to it (no money)
//   manager / owner: the decision queue — To review · Disputes · In repair · All, plus Insights for owners
import { Link, useSearchParams } from "react-router-dom";
import { useScenario } from "../logic/store.jsx";
import { accessLevel } from "../logic/lifecycle.js";
import { isOpenCase, damageStats } from "../logic/damage.js";
import { date, inr, pct, relative } from "../logic/format.js";
import { DamageBadge } from "../components/damage.jsx";
import { AppBar, TabBar } from "./parts.jsx";

export default function MDamage() {
  const { user, vehicles, damages } = useScenario();
  const role = accessLevel(user);
  const [params, setParams] = useSearchParams();
  const vehicleOf = (d) => vehicles.find((v) => v.id === d.vehicleId);
  const newest = (a, b) => new Date(b.foundAt) - new Date(a.foundAt);

  const TABS = role === "staff"
    ? { waiting: ["Waiting for manager", (d) => d.foundBy === user.name && isOpenCase(d)], mine: ["All mine", (d) => d.foundBy === user.name] }
    : {
        open: ["To review", (d) => d.status === "open"],
        disputed: ["Disputes", (d) => d.status === "disputed"],
        repair: ["In repair", (d) => d.status === "repair"],
        all: ["All", () => true],
        ...(role === "owner" ? { insights: ["Insights", null] } : {}),
      };
  const tab = TABS[params.get("tab")] ? params.get("tab") : Object.keys(TABS)[0];
  const list = TABS[tab][1] ? damages.filter(TABS[tab][1]).sort(newest) : [];
  const count = (k) => (TABS[k][1] ? damages.filter(TABS[k][1]).length : null);

  return (
    <div className="m-page">
      <AppBar title="Damage" sub={role === "staff" ? "Reported by me" : "Decide, track, recover"} />
      <div className="m-body">
        <div className="m-chips">
          {Object.entries(TABS).map(([k, [label]]) => (
            <button key={k} className={tab === k ? "on" : ""} onClick={() => setParams({ tab: k }, { replace: true })}>
              {label}{count(k) !== null && k !== "all" && k !== "mine" ? ` ${count(k)}` : ""}
            </button>
          ))}
        </div>
        {tab === "open" && list.length > 0 && <p className="m-hint">Oldest first is fairest: the customer is waiting for an answer.</p>}
        {tab === "insights" ? <Insights damages={damages} vehicles={vehicles} /> : (
          <>
            {list.length === 0 && <p className="m-empty">Nothing here.</p>}
            {(tab === "open" ? [...list].reverse() : list).slice(0, 60).map((d) => {
              const v = vehicleOf(d);
              return (
                <Link key={d.id} to={`/m/case/${d.id}`} className="m-card m-line">
                  <span className="m-grow">
                    <b>{d.type} · {d.part}</b>
                    <small>{v?.model} · {v?.reg}</small>
                    <small>{d.customer ? `${d.customer} · ` : ""}{role === "staff" ? date(d.foundAt) : `found ${relative(d.foundAt)}`}</small>
                  </span>
                  <span className="m-right">
                    <DamageBadge status={d.status} />
                    {role !== "staff" && <b className="m-money">{inr(d.charge || d.estimate || 0)}</b>}
                  </span>
                </Link>
              );
            })}
          </>
        )}
      </div>
      <TabBar />
    </div>
  );
}

// Owner insights: where damage comes from and what it costs (90 days)
function Insights({ damages, vehicles }) {
  const ds = damageStats(damages, new Date(Date.now() - 90 * 86400000), new Date());
  const Bars = ({ title, rows, name }) => {
    const max = Math.max(...rows.map((r) => r.count), 1);
    return (
      <div className="m-card">
        <b>{title}</b>
        {rows.slice(0, 5).map((r) => (
          <div key={r.key} className="m-hbar"><span>{name ? name(r.key) : r.key}</span><i style={{ width: `${(r.count / max) * 100}%` }} /><b>{r.count}</b></div>
        ))}
        {rows.length === 0 && <p className="m-empty">No data.</p>}
      </div>
    );
  };
  return (
    <>
      <div className="m-card m-facts">
        <div><span>Damage cases (90 days)</span><b>{ds.count}</b></div>
        <div><span>Repair value</span><b>{inr(ds.estimate)}</b></div>
        <div><span>Recovered from customers</span><b className="green">{inr(ds.charged)}</b></div>
        <div><span>Recovery rate</span><b>{pct(ds.recoveryRate)}</b></div>
        <div><span>Average days to close</span><b>{ds.avgDays.toFixed(1)}</b></div>
        <div><span>False alarms rejected</span><b>{pct(ds.rejectedRate)}</b></div>
      </div>
      <Bars title="Most damaged parts" rows={ds.byPart} />
      <Bars title="Vehicles with most damage" rows={ds.byVehicle} name={(id) => vehicles.find((v) => v.id === id)?.model || "—"} />
      <Bars title="Repeat customers" rows={ds.byCustomer.filter((r) => r.key && r.key !== "undefined")} />
      <Bars title="Damage found after whose hand over" rows={ds.byStaff.filter((r) => r.key && r.key !== "undefined")} />
      <p className="m-hint">A high count after one person's hand over can mean marks are being missed before the vehicle leaves.</p>
    </>
  );
}
