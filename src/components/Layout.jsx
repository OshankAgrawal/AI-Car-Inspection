// App frame after login: navy sidebar + top bar + the current page.
// Sets the scenario's accent colour as a CSS variable (--accent).
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { LayoutDashboard, CarFront, ClipboardCheck, RotateCcw, LogOut, CalendarDays, BarChart3, KeyRound, Settings, Plus, ScanLine } from "lucide-react";
import { useScenario, useStore } from "../logic/store.jsx";
import { ADDONS } from "../data/addons.js";
import { page } from "../animations/motion.js";
import { date } from "../logic/format.js";

export default function Layout() {
  const { scenario, user, damages } = useScenario();
  const { actions } = useStore();
  const navigate = useNavigate();
  const location = useLocation();

  if (!scenario) return <Navigate to="/" replace />;

  const reviews = damages.filter((d) => d.status === "open" || d.status === "disputed").length;
  const Icon = scenario.icon;
  const nav = [
    { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/vehicles", label: scenario.vehiclesLabel, icon: CarFront },
    ...(scenario.id === "service" ? [] : [{ to: "/bookings", label: scenario.id === "hotel" ? "Guest trips" : "Bookings", icon: CalendarDays }]),
    { to: "/damage", label: "Damage", icon: ClipboardCheck, count: reviews },
    { to: "/reports", label: "Reports", icon: BarChart3 },
    ...(user.role === "Super Admin" ? [{ to: "/settings", label: "Settings", icon: Settings }] : []),
  ];

  const switchScenario = () => { actions.logout(); navigate("/explore"); };

  return (
    <div className="shell" style={{ "--accent": scenario.accent }}>
      <aside className="sidebar">
        <div className="brand">Robotronix<span>.</span></div>
        <div className="scenario-chip"><Icon size={16} /> {scenario.name}</div>
        <nav>
          {nav.map(({ to, label, icon: NavIcon, count }) => (
            <NavLink key={to} to={to} className="nav-link">
              <NavIcon size={18} /> <span>{label}</span>
              {count > 0 && <em className="nav-count">{count}</em>}
            </NavLink>
          ))}
          {scenario.addons?.length > 0 && <p className="nav-section">Add-ons</p>}
          {scenario.addons?.map((id) => {
            const AddonIcon = ADDONS[id].icon;
            return (
              <NavLink key={id} to={`/addons/${id}`} className="nav-link">
                <AddonIcon size={18} /> <span>{ADDONS[id].name}</span> <em className="nav-new">NEW</em>
              </NavLink>
            );
          })}
        </nav>
        <div className="sidebar-user">
          <div className="avatar">{user.name.split(" ").map((w) => w[0]).join("")}</div>
          <div>
            <strong>{user.name}</strong>
            <span>{user.role}</span>
          </div>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <span className="demo-badge">DEMO MODE · Sample data</span>
          <span className="muted small hide-sm">{date(new Date())}</span>
          <div className="topbar-actions">
            {scenario.id === "service" ? (
              <>
                <Link to="/visits/new" className="btn primary sm"><Plus size={15} /> New visit</Link>
                <Link to={`/handover/new/${user.role === "Pickup Driver" ? "pickup" : "checkin"}`} className="btn accent sm"><ScanLine size={15} /> Inspect</Link>
              </>
            ) : (
              <>
                <Link to="/handover/new/pickup" className="btn primary sm"><KeyRound size={15} /> Hand over</Link>
                <Link to="/handover/new/return" className="btn accent sm"><CarFront size={15} /> Receive</Link>
              </>
            )}
            <button className="btn ghost sm" onClick={actions.reset} title="Restore original demo data"><RotateCcw size={15} /> <span className="hide-sm">Reset demo</span></button>
            <button className="btn ghost sm" onClick={switchScenario}><LogOut size={15} /> <span className="hide-sm">Switch scenario</span></button>
          </div>
        </header>

        <AnimatePresence mode="wait">
          <motion.main key={location.pathname} className="content" {...page}>
            <Outlet />
          </motion.main>
        </AnimatePresence>
      </div>
    </div>
  );
}
