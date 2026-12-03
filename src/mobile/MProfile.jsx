// Account, business, server and sign out   (Flutter: profile_screen.dart)
import { useNavigate } from "react-router-dom";
import { LogOut, Monitor, Server, Building2 } from "lucide-react";
import { useScenario, useStore } from "../logic/store.jsx";
import { isOpenCase } from "../logic/damage.js";
import { AppBar, TabBar } from "./parts.jsx";

export default function MProfile() {
  const { scenario, user, damages, events } = useScenario();
  const { actions } = useStore();
  const navigate = useNavigate();
  const handovers = events.filter((e) => e.by === user.name && e.title.endsWith("sealed")).length;
  const reported = damages.filter((d) => d.foundBy === user.name).length;

  return (
    <div className="m-page">
      <AppBar title="Profile" />
      <div className="m-body">
        <div className="m-card m-center">
          <span className="m-avatar big">{user.name.split(" ").map((w) => w[0]).join("")}</span>
          <b>{user.name}</b>
          <small className="muted">{user.role}</small>
        </div>
        <div className="m-stats light">
          <div><b>{handovers}</b><span>Handovers sealed</span></div>
          <div><b>{reported}</b><span>Damage reported</span></div>
        </div>
        <div className="m-card">
          <div className="m-line"><Building2 size={18} /><span className="m-grow"><b>Business</b><small>{scenario.name}</small></span></div>
          <div className="m-line"><Server size={18} /><span className="m-grow"><b>Server</b><small>{window.location.origin}</small></span></div>
          <a className="m-line" href="/dashboard"><Monitor size={18} /><span className="m-grow"><b>Open web dashboard</b><small>Bookings, damage decisions, reports</small></span></a>
        </div>
        <button className="m-btn ghost danger" onClick={() => { actions.logout(); navigate("/m/welcome", { replace: true }); }}><LogOut size={18} /> Sign out</button>
        <p className="m-hint center">AI Car Inspection by Robotronix · v1.0 POC</p>
      </div>
      <TabBar />
    </div>
  );
}
