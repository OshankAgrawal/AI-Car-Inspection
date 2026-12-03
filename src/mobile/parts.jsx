// Small building blocks shared by the mobile screens (= Flutter widgets in mobile_app/lib/widgets).
import { NavLink, useNavigate } from "react-router-dom";
import { ChevronLeft, Home, ShieldAlert, UserRound, Car, LayoutDashboard } from "lucide-react";
import { STATUS, statusOf, accessLevel } from "../logic/lifecycle.js";
import { useScenario } from "../logic/store.jsx";
import { isOpenCase } from "../logic/damage.js";

// Top app bar. back = show a back arrow; right = optional button on the right
export function AppBar({ title, sub, back, right }) {
  const navigate = useNavigate();
  return (
    <header className="m-appbar">
      {back && <button className="m-icon" aria-label="Back" onClick={() => (typeof back === "function" ? back() : navigate(-1))}><ChevronLeft size={22} /></button>}
      <div className="m-appbar-title">
        <h1>{title}</h1>
        {sub && <p>{sub}</p>}
      </div>
      {right}
    </header>
  );
}

// Bottom navigation — different per role:
//   staff   : Tasks · Damage (mine) · Profile
//   manager : Today · Damage (decide) · Fleet · Profile
//   owner   : Overview · Damage · Fleet · Profile
export function TabBar() {
  const { user, damages, scenario } = useScenario();
  const role = accessLevel(user);
  const badge = role === "staff"
    ? damages.filter((d) => d.foundBy === user.name && isOpenCase(d)).length
    : damages.filter(isOpenCase).length;
  const tabs = [
    { to: "/m/home", icon: role === "owner" ? LayoutDashboard : Home, label: { staff: "Tasks", manager: "Today", owner: "Overview" }[role] },
    { to: "/m/damage", icon: ShieldAlert, label: "Damage", badge },
    ...(role === "staff" ? [] : [{ to: "/m/fleet", icon: Car, label: scenario.fleetLifecycle === "service" ? "Visits" : "Fleet" }]),
    { to: "/m/profile", icon: UserRound, label: "Profile" },
  ];
  return (
    <nav className="m-tabbar">
      {tabs.map(({ to, icon: Icon, label, badge: b }) => (
        <NavLink key={to} to={to} className={({ isActive }) => (isActive ? "on" : "")}>
          <span className="m-tab-icon"><Icon size={22} />{b > 0 && <i>{b}</i>}</span>
          {label}
        </NavLink>
      ))}
    </nav>
  );
}

export function StatusPill({ vehicle, scenario }) {
  const s = statusOf(vehicle);
  const label = scenario?.labels?.[s] || STATUS[s]?.label || s;
  return <span className={`m-pill tone-${STATUS[s]?.tone || "grey"}`}>{label}</span>;
}

// Bottom sheet (slides up over the screen)
export function Sheet({ title, onClose, children }) {
  return (
    <div className="m-sheet-bg" onClick={onClose}>
      <div className="m-sheet" onClick={(e) => e.stopPropagation()}>
        <span className="m-sheet-grip" />
        <h2>{title}</h2>
        {children}
      </div>
    </div>
  );
}

// Tappable number tile (dashboards). tone = red | amber | blue | green
export function Tile({ label, value, note, tone, onClick }) {
  return (
    <button className={`m-tile ${tone || ""}`} onClick={onClick} disabled={!onClick}>
      <b>{value}</b><span>{label}</span>{note && <small>{note}</small>}
    </button>
  );
}

// Which handover a vehicle needs now: shared with the web (src/logic/handover.js)
export { handoverFor } from "../logic/handover.js";
