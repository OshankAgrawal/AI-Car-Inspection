// Two big buttons: "Hand over vehicle" and "Receive vehicle" with how many vehicles are waiting.
// Used on the dashboards. Each opens /handover/new/:type to pick the vehicle.
import { Link } from "react-router-dom";
import { KeyRound, CarFront, ChevronRight } from "lucide-react";
import { useScenario } from "../logic/store.jsx";
import { HANDOVER, vehiclesFor, customerWord } from "../logic/handover.js";
import { statusOf } from "../logic/lifecycle.js";

export default function HandoverChoice() {
  const { scenario, vehicles } = useScenario();
  const give = vehiclesFor("pickup", vehicles, scenario);
  const take = vehiclesFor("return", vehicles, scenario);
  const late = take.filter((v) => statusOf(v) === "overdue").length;
  return (
    <div className="ho-choice">
      <Link to="/handover/new/pickup" className="ho-option give">
        <span className="ho-icon"><KeyRound size={26} /></span>
        <span className="ho-text">
          <b>{HANDOVER.pickup.label}</b>
          <small>Give a vehicle to the {customerWord(scenario)}</small>
        </span>
        <span className="ho-count">{give.length}<small>ready</small></span>
        <ChevronRight size={20} />
      </Link>
      <Link to="/handover/new/return" className="ho-option take">
        <span className="ho-icon"><CarFront size={26} /></span>
        <span className="ho-text">
          <b>{HANDOVER.return.label}</b>
          <small>Take it back · AI checks for new damage</small>
        </span>
        <span className="ho-count">{take.length}<small>{late ? `${late} overdue` : "out"}</small></span>
        <ChevronRight size={20} />
      </Link>
    </div>
  );
}
