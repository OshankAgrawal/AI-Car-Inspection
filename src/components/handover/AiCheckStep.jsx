// Step 3 (return only) — AI looks for new damage, a human accepts or rejects each finding.
// Nothing becomes a damage record without a human decision.
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { Loader2, Sparkles } from "lucide-react";
import { detectDamage } from "../../ai/detectDamage.js";
import { mediaUrl } from "../../logic/api.js";
import { knownMatch } from "../../logic/damage.js";
import { date } from "../../logic/format.js";
import { stagger, item } from "../../animations/motion.js";

// result / decisions live in the parent (Handover.jsx) so they survive going Back.
// decisions = { [findingIndex]: true (accepted) | false (rejected) }
export default function AiCheckStep({ vehicle, photos, video, known = [], manual = [], result, setResult, decisions, setDecisions }) {
  const [error, setError] = useState("");
  // Findings that match damage already on record are not new: pre-rejected so nobody is charged twice
  const knownOf = (f) => knownMatch({ ...f, vehicleId: vehicle.id }, known);
  useEffect(() => {
    if (!result) detectDamage({ vehicle, photos, video }).then((r) => {
      const auto = {};
      r.findings.forEach((f, i) => { if (knownOf(f)) auto[i] = false; });
      setDecisions(auto);
      setResult(r);
    }).catch((e) => setError(e.message));
  }, []); // run once when the step opens

  if (error) return <p className="muted">AI check failed: {error}</p>;

  if (!result) {
    return <p className="ai-loading"><Loader2 className="spin" size={20} /> {video ? "AI is checking the walk-around video…" : `Comparing ${Object.keys(photos).length} photos with the previous handover…`}</p>;
  }

  return (
    <>
      <p className="muted">
        {result.findings.length} possible issue(s) found. Accept only what you can see yourself.
        {manual.length > 0 && ` Plus ${manual.length} added by you.`}
      </p>
      <motion.div className="ai-list" {...stagger}>
        {result.findings.map((f, i) => (
          <motion.div key={i} className="card ai-finding" variants={item}>
            <div className="ai-photo">
              {f.frame ? <img src={mediaUrl(f.frame)} alt={f.part} /> : photos[f.angle]?.url && <img src={photos[f.angle].url} alt={f.angle} />}
              {!f.frame && photos[f.angle]?.url && <span className="ai-marker" style={{ left: f.x + "%", top: f.y + "%" }} />}
            </div>
            <div className="ai-text">
              {result.simulated && <span className="tag-sim"><Sparkles size={12} /> Simulated AI observation</span>}
              <h3>{f.type} · {f.part}</h3>
              {knownOf(f) && <p className="small known-tag">Already recorded on {date(knownOf(f).foundAt)} — not new damage</p>}
              <p className="muted small">{f.angle}{f.timestamp != null ? ` at ${f.timestamp}s` : ""} · {f.severity} · confidence {Math.round(f.confidence * 100)}%</p>
              <div className="row gap">
                <button className={`btn sm ${decisions[i] === true ? "primary" : "ghost"}`} onClick={() => setDecisions({ ...decisions, [i]: true })}>Accept</button>
                <button className={`btn sm ${decisions[i] === false ? "danger" : "ghost"}`} onClick={() => setDecisions({ ...decisions, [i]: false })}>Reject</button>
              </div>
            </div>
          </motion.div>
        ))}
      </motion.div>
    </>
  );
}
