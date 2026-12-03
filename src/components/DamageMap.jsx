// Top-view diagram of a car (or side view of a bike) with every damage marked on its zone.
// Red = waiting for a decision / disputed, amber = known damage still on the vehicle.
// Click a zone (when onZone is given) to pick that area, e.g. when recording damage.
import { zoneOf, isOpenCase, onVehicle } from "../logic/damage.js";

const CAR = {
  front: { x: 60, y: 8, w: 80, h: 22, label: "Front" },
  hood: { x: 50, y: 34, w: 100, h: 46, label: "Bonnet" },
  lf: { x: 14, y: 70, w: 32, h: 60, label: "LF" },
  rf: { x: 154, y: 70, w: 32, h: 60, label: "RF" },
  roof: { x: 50, y: 84, w: 100, h: 92, label: "Roof / cabin" },
  lr: { x: 14, y: 134, w: 32, h: 60, label: "LR" },
  rr: { x: 154, y: 134, w: 32, h: 60, label: "RR" },
  rear: { x: 60, y: 210, w: 80, h: 22, label: "Rear" },
  wheels: { x: 50, y: 180, w: 100, h: 26, label: "Wheels" },
};
const BIKE = {
  front: { x: 8, y: 70, w: 44, h: 60, label: "Front" },
  hood: { x: 56, y: 40, w: 50, h: 40, label: "Tank" },
  roof: { x: 110, y: 40, w: 46, h: 40, label: "Seat" },
  lf: { x: 56, y: 84, w: 50, h: 46, label: "Left" },
  rf: { x: 110, y: 84, w: 46, h: 46, label: "Right" },
  lr: { x: 56, y: 84, w: 0, h: 0, label: "" },
  rr: { x: 110, y: 84, w: 0, h: 0, label: "" },
  rear: { x: 160, y: 70, w: 34, h: 60, label: "Rear" },
  wheels: { x: 56, y: 134, w: 100, h: 26, label: "Wheels" },
};

export default function DamageMap({ vehicle, damages, highlight, onZone, compact }) {
  const bike = vehicle?.category === "Motorcycle";
  const zones = bike ? BIKE : CAR;
  const live = damages.filter(onVehicle);
  const toneOf = (zone) => {
    const here = live.filter((d) => zoneOf(d.part) === zone);
    if (highlight && zoneOf(highlight.part) === zone) return "focus";
    if (here.some(isOpenCase)) return "open";
    return here.length ? "known" : "";
  };
  const countOf = (zone) => live.filter((d) => zoneOf(d.part) === zone).length;

  return (
    <figure className={`damage-map ${compact ? "compact" : ""}`}>
      <svg viewBox={bike ? "0 0 200 170" : "0 0 200 240"} role="img" aria-label="Damage map">
        {!bike && <rect x="30" y="4" width="140" height="232" rx="46" className="dm-body" />}
        {bike && <rect x="4" y="36" width="192" height="128" rx="40" className="dm-body" />}
        {Object.entries(zones).filter(([, z]) => z.w).map(([id, z]) => (
          <g key={id} className={`dm-zone ${toneOf(id)} ${onZone ? "pick" : ""}`} onClick={() => onZone?.(id)}>
            <rect x={z.x} y={z.y} width={z.w} height={z.h} rx="8" />
            <text x={z.x + z.w / 2} y={z.y + z.h / 2 + 3}>{countOf(id) ? (z.w < 40 ? `${z.label} ${countOf(id)}` : `${z.label} · ${countOf(id)}`) : z.label}</text>
          </g>
        ))}
      </svg>
      {!compact && (
        <figcaption className="dm-legend small muted">
          <span><i className="open" /> Awaiting decision</span>
          <span><i className="known" /> Known damage on vehicle</span>
          {highlight && <span><i className="focus" /> This damage</span>}
        </figcaption>
      )}
    </figure>
  );
}
