// Step 2 — readings (odometer, fuel, helmets for bikes) + condition checklist.
import { isBike } from "../../data/checklists.js";

export default function DetailsStep({ vehicle, checklist, details, setDetails }) {
  const set = (key, value) => setDetails({ ...details, [key]: value });
  const toggle = (item) =>
    set("checks", details.checks.includes(item) ? details.checks.filter((c) => c !== item) : [...details.checks, item]);

  return (
    <div className="details-step">
      <div className="form-grid">
        <label className="field">
          <span>Odometer (km)</span>
          <input type="number" className="mono" value={details.odometer} onChange={(e) => set("odometer", e.target.value)} />
        </label>
        <label className="field">
          <span>Fuel level — {details.fuel}%</span>
          <input type="range" min="0" max="100" step="5" value={details.fuel} onChange={(e) => set("fuel", e.target.value)} />
        </label>
        {isBike(vehicle) && (
          <label className="field">
            <span>Helmets</span>
            <input type="number" min="0" max="2" value={details.helmets} onChange={(e) => set("helmets", e.target.value)} />
          </label>
        )}
      </div>

      <p className="eyebrow">Condition checklist</p>
      <div className="checklist">
        {checklist.map((c) => (
          <label key={c} className={`check ${details.checks.includes(c) ? "on" : ""}`}>
            <input type="checkbox" checked={details.checks.includes(c)} onChange={() => toggle(c)} /> {c}
          </label>
        ))}
      </div>
    </div>
  );
}
