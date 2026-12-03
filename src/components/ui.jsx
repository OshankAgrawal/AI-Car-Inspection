// Small building blocks used everywhere: status badge, number plate, animated number.
import { useEffect, useState } from "react";
import { animate } from "motion/react";
import { STATUS, statusOf } from "../logic/lifecycle.js";
import { useScenario } from "../logic/store.jsx";
import { formatValue } from "../logic/format.js";

// Coloured pill showing a vehicle's status (colour + text, never colour alone)
export function StatusBadge({ vehicle, status }) {
  const { scenario } = useScenario();
  const key = status || statusOf(vehicle);
  const meta = STATUS[key];
  const label = scenario?.labels?.[key] || meta.label;
  return (
    <span className={`badge tone-${meta.tone}`}>
      <span className="dot" /> {label}
    </span>
  );
}

// Number plate chip. "DEMO" marks it as fictional data.
export function Plate({ reg }) {
  return (
    <span className="plate">
      <span className="plate-ind">IND</span>
      {reg}
      <span className="plate-demo">DEMO</span>
    </span>
  );
}

// Number that counts up when it first appears (respects reduced motion via MotionConfig)
export function CountUp({ value, format }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const controls = animate(0, value, { duration: 0.9, ease: "easeOut", onUpdate: setShown });
    return () => controls.stop();
  }, [value]);
  return <>{formatValue(shown, format)}</>;
}
