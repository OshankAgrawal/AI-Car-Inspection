// Super Admin settings (service station): capture method, customer confirmation and report sending per stage.
// URL: /settings
import { useState } from "react";
import { Save, Check } from "lucide-react";
import { useScenario, useStore } from "../logic/store.jsx";
import { STAGES, STAGE_ORDER, CAPTURE, CONFIRM, CHANNEL, settingsOf, isSuperAdmin } from "../logic/service.js";

export default function Settings() {
  const { user } = useScenario();
  const { state, actions } = useStore();
  const [s, setS] = useState(settingsOf(state));
  const [saved, setSaved] = useState(false);
  if (!isSuperAdmin(user)) return <p className="empty">Only the Super Admin can change settings.</p>;
  const set = (group, stage, value) => { setS({ ...s, [group]: { ...s[group], [stage]: value } }); setSaved(false); };
  const Choice = ({ group, stage, options }) => (
    <div className="seg-choice small">{Object.entries(options).map(([k, l]) => <button key={k} className={s[group][stage] === k ? "on" : ""} onClick={() => set(group, stage, k)}>{l}</button>)}</div>
  );
  return (
    <div className="settings-page">
      <p className="eyebrow">Super Admin</p>
      <h1>Inspection settings</h1>
      <p className="muted">Defaults for each inspection point. Staff can still switch capture method and confirmation on the spot.</p>
      <section className="card">
        <table className="table">
          <thead><tr><th>Inspection</th><th>Capture</th><th>Customer confirmation</th><th>Send report</th></tr></thead>
          <tbody>
            {STAGE_ORDER.map((st) => (
              <tr key={st}>
                <td><b>{STAGES[st].label}</b><br /><small className="muted">{STAGES[st].where === "dock" ? "At the dock" : "At customer's location"}</small></td>
                <td><Choice group="capture" stage={st} options={CAPTURE} /></td>
                <td><Choice group="confirm" stage={st} options={CONFIRM} /></td>
                <td><Choice group="send" stage={st} options={{ manual: "Manual (when required)", auto: "Automatic" }} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section className="card form-grid">
        <label className="field"><span>Send reports by</span>
          <select value={s.channel} onChange={(e) => { setS({ ...s, channel: e.target.value }); setSaved(false); }}>{Object.entries(CHANNEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
        <label className="field"><span>Dock cameras (one per line)</span>
          <textarea rows={5} value={s.cameras.join("\n")} onChange={(e) => { setS({ ...s, cameras: e.target.value.split("\n").filter(Boolean) }); setSaved(false); }} /></label>
      </section>
      <p className="muted small">Automatic sending needs a WhatsApp / SMS provider on the server (see docs). In this demo "automatic" marks the report as sent; "manual" puts it in the staff's "Reports to send" list.</p>
      <button className="btn primary lg" onClick={() => { actions.saveSettings(s); setSaved(true); }}>{saved ? <><Check size={16} /> Saved</> : <><Save size={16} /> Save settings</>}</button>
    </div>
  );
}
