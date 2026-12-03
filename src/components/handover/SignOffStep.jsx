// Last step — summary + customer/guest sign-off with OTP (simulated: the code is shown on screen).
import { useState } from "react";
import { Lock } from "lucide-react";

const DEMO_OTP = "4821";

export default function SignOffStep({ summary, defaultName, onSeal }) {
  const [name, setName] = useState(defaultName || "");
  const [otp, setOtp] = useState("");
  const ready = name.trim() && otp === DEMO_OTP;

  return (
    <div className="signoff">
      <dl className="facts">
        {Object.entries(summary).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
      </dl>
      <div className="form-grid">
        <label className="field">
          <span>Customer / chauffeur name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="field">
          <span>OTP sent to their phone <em className="muted">(demo OTP: {DEMO_OTP})</em></span>
          <input className="mono" maxLength={4} value={otp} onChange={(e) => setOtp(e.target.value)} />
        </label>
      </div>
      <button className="btn primary lg" disabled={!ready} onClick={() => onSeal(name)}>
        <Lock size={16} /> Confirm & seal handover
      </button>
      <p className="muted small">Once sealed, this record cannot be edited.</p>
    </div>
  );
}
