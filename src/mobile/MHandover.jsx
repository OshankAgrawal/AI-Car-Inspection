// =========================================================
// HANDOVER (Flutter: handover_screen.dart) — one screen per step, progress bar on top:
//   1 Check   known damage on record (+ add damage seen now)
//   2 Video   walk-around video + odometer + fuel
//   3 AI      (return only) upload → AI findings → Accept / Reject each, add missed damage
//   4 Sign    summary, customer name, OTP → Confirm & seal
//   → Sealed  success screen
// Saves exactly the same records as the web wizard (actions.completeHandover).
// =========================================================
import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Video, Check, X, Plus, ShieldCheck, Sparkles, Trash2, Clock, Camera, Cctv, Smartphone, MessageCircle, Loader2 } from "lucide-react";
import { STAGES, settingsOf, CAPTURE, CONFIRM, whatsappUrl } from "../logic/service.js";
import { actionLabel } from "../logic/handover.js";
import { useScenario, useStore } from "../logic/store.jsx";
import { LIFECYCLES, lifecycleOf } from "../logic/lifecycle.js";
import { onVehicle, knownMatch, partsFor, DAMAGE_TYPES, SEVERITIES } from "../logic/damage.js";
import { getSession, mediaUrl } from "../logic/api.js";
import DamageMap from "../components/DamageMap.jsx";
import { AppBar, Sheet } from "./parts.jsx";

const OTP = "4821"; // demo OTP

// Upload with real progress (fetch has none). Same call as Flutter Api.detect()
function upload(vehicle, video, skipAi, onProgress, photos = {}) {
  return new Promise((resolve, reject) => {
    const form = new FormData();
    form.append("vehicle", JSON.stringify({ category: vehicle.category, model: vehicle.model }));
    form.append("angles", "[]");
    if (video) form.append("video", video);
    Object.entries(photos).forEach(([k, p]) => p.file && form.append(k, p.file));
    if (skipAi) form.append("skip_ai", "1");
    const x = new XMLHttpRequest();
    x.open("POST", "/api/ai/detect");
    x.setRequestHeader("Authorization", "Bearer " + getSession()?.token);
    x.upload.onprogress = (e) => e.lengthComputable && onProgress?.(e.loaded / e.total);
    x.onload = () => {
      const data = JSON.parse(x.responseText || "{}");
      x.status < 300 ? resolve(data) : reject(new Error(data.detail || "Upload failed"));
    };
    x.onerror = () => reject(new Error("Cannot reach the server. Check Wi-Fi."));
    x.send(form);
  });
}

export default function MHandover() {
  const { id, type } = useParams();
  const navigate = useNavigate();
  const { scenario, user, vehicles, damages } = useScenario();
  const { state, actions } = useStore();
  const v = vehicles.find((x) => x.id === id);
  const svc = scenario.fleetLifecycle === "service" ? STAGES[type] : null; // service station inspection stage
  const settings = settingsOf(state);

  const [step, setStep] = useState(0);
  const [video, setVideo] = useState(null);
  const [odometer, setOdometer] = useState("");
  const [fuel, setFuel] = useState(50);
  const [manual, setManual] = useState([]);
  const [adding, setAdding] = useState(false);
  const [ai, setAi] = useState(null);
  const [progress, setProgress] = useState(null);
  const [decisions, setDecisions] = useState({});
  const [name, setName] = useState(type === "return" ? v?.customer || "" : "");
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sealed, setSealed] = useState(null);
  const [method, setMethod] = useState(svc ? settings.capture[type] : null); // dock | phone
  const [photos, setPhotos] = useState({});
  const [capturing, setCapturing] = useState(false);
  const [how, setHow] = useState(svc ? settings.confirm[type] : "otp"); // otp | whatsapp | none

  if (!v) return <div className="m-page"><AppBar title="Not found" back /></div>;
  const isReturn = svc ? !!svc.compare : type === "return";
  const steps = svc ? ["Check", "Capture", "AI check", "Confirm"] : ["Check", "Video", ...(isReturn ? ["AI check"] : []), "Sign-off"];
  const shots = Object.keys(photos).length;
  const sample = v.image ? `/vehicles/${v.image}.jpg` : null;
  const dock = () => { setCapturing(true); setTimeout(() => { setPhotos(Object.fromEntries(settings.cameras.map((c) => [c, { url: sample, camera: true }]))); setCapturing(false); setAi(null); }, 1200); };
  const addPhotos = (files) => { const n = { ...photos }; [...files].forEach((f) => { n[`Photo ${Object.keys(n).length + 1}`] = { file: f, url: URL.createObjectURL(f) }; }); setPhotos(n); setAi(null); };
  const known = damages.filter((d) => d.vehicleId === v.id && onVehicle(d));
  const findings = (ai?.findings || []).map((f) => ({ ...f, vehicleId: v.id }));
  const accepted = [...findings.filter((_, i) => decisions[i] === true), ...manual];
  const to = Object.values(LIFECYCLES[lifecycleOf(v, scenario)]).flat().find((a) => a.handover === type)?.to;
  const current = steps[step];

  const runAi = async () => {
    setError(""); setProgress(0);
    try {
      const r = await upload(v, video, false, setProgress, photos);
      const pre = {};
      r.findings.forEach((f, i) => { if (knownMatch({ ...f, vehicleId: v.id }, damages)) pre[i] = false; });
      setAi(r); setDecisions(pre);
    } catch (e) { setError(e.message); }
    setProgress(null);
  };

  const seal = async () => {
    setBusy(true); setError("");
    try {
      const media = ai || (video || Object.values(photos).some((p) => p.file) ? await upload(v, video, true, setProgress, photos) : null);
      actions.completeHandover({
        vehicle: v, type, to, signedBy: svc ? v.customer : name.trim(), user, findings: accepted,
        details: { photos: shots, odometer, fuel, checks: 0, video: media?.video || null, files: media?.photos || {}, source: "mobile",
          ...(svc && { method, confirm: how, shots: Object.entries(photos).filter(([, p]) => !p.file && p.url).map(([k, p]) => ({ label: k, url: p.url })) }) },
      });
      setSealed({ count: accepted.length });
    } catch (e) { setError(e.message); setBusy(false); }
    setProgress(null);
  };

  const canNext = {
    Check: true,
    Video: !!video || odometer !== "",
    Capture: shots > 0 || !!video,
    "AI check": ai && findings.every((_, i) => decisions[i] !== undefined),
  }[current];

  // ---------- Sealed ----------
  if (sealed) {
    return (
      <div className="m-page m-done">
        <div className="m-done-icon"><ShieldCheck size={56} /></div>
        <h1>{svc ? `${svc.label} sealed` : isReturn ? "Vehicle received" : "Vehicle handed over"}</h1>
        <p>{v.model} · {v.reg}</p>
        <p className="muted">{sealed.count ? (svc && !svc.compare ? `${sealed.count} existing mark(s) recorded as pre-existing.` : `${sealed.count} damage record(s) sent to your manager.`) : "No new damage."} This record can no longer be edited.</p>
        {svc && (settings.send[type] === "auto"
          ? <p className="m-tag navy">Report sent automatically</p>
          : <a className="m-btn ghost" style={{ marginTop: 16 }} href={whatsappUrl(v, type)} target="_blank" rel="noreferrer"
              onClick={() => actions.sendReport(vehicles.find((x) => x.id === v.id) || v, type, user, settings.channel)}><MessageCircle size={18} /> Send report to customer</a>)}
        <footer className="m-footer">
          <button className="m-btn primary" onClick={() => navigate("/m/home", { replace: true })}>Back to vehicles</button>
        </footer>
      </div>
    );
  }

  return (
    <div className="m-page">
      <AppBar title={svc ? svc.label : isReturn ? "Receive vehicle" : "Hand over vehicle"} sub={`${v.model} · ${v.reg}${v.jobNo ? ` · ${v.jobNo}` : ""}`}
        back={() => (step ? setStep(step - 1) : navigate(-1))} />
      <div className="m-steps">
        {steps.map((s, i) => <span key={s} className={i < step ? "done" : i === step ? "on" : ""}><i />{s}</span>)}
      </div>

      <div className="m-body">
        {/* ---------- 1. Known damage ---------- */}
        {current === "Check" && (
          <>
            <h3 className="m-h">Already on record <span className="m-count">{known.length}</span></h3>
            <div className="m-card">
              <DamageMap vehicle={v} damages={[...known, ...manual.map((m) => ({ ...m, status: "open", vehicleId: v.id }))]} compact />
              {known.length === 0 && <p className="m-empty">No known damage on this vehicle.</p>}
              {known.map((d) => (
                <div key={d.id} className="m-line"><span className="m-tag amber">Known</span><span className="m-grow"><b>{d.type} · {d.part}</b><small>{d.severity}</small></span></div>
              ))}
              {manual.map((m, i) => (
                <div key={i} className="m-line"><span className="m-tag red">New</span><span className="m-grow"><b>{m.type} · {m.part}</b><small>{m.severity}{m.note ? ` · ${m.note}` : ""}</small></span>
                  <button className="m-icon" aria-label="Remove" onClick={() => setManual(manual.filter((_, j) => j !== i))}><Trash2 size={16} /></button></div>
              ))}
            </div>
            <p className="m-hint">
              {isReturn
                ? "These are not new. Only damage that is not on this list will be charged."
                : "Walk around the vehicle now. Add anything that is not on this list, so the customer is not blamed for it later."}
            </p>
            <button className="m-btn ghost" onClick={() => setAdding(true)}><Plus size={18} /> Add damage I can see</button>
          </>
        )}

        {/* ---------- 2. Video + readings ---------- */}
        {current === "Video" && (
          <>
            <label className={`m-capture ${video ? "has" : ""}`}>
              <input type="file" accept="video/*" capture="environment" hidden
                onChange={(e) => { setVideo(e.target.files[0] || null); setAi(null); setDecisions({}); }} />
              {video ? (
                <>
                  <video src={URL.createObjectURL(video)} muted playsInline controls />
                  <span className="m-capture-ok"><Check size={16} /> Video ready · {(video.size / 1048576).toFixed(1)} MB · tap to record again</span>
                </>
              ) : (
                <>
                  <span className="m-capture-icon"><Video size={34} /></span>
                  <b>Record walk-around video</b>
                  <small>Start at the front · walk slowly · 1–2 m away · under 60 s</small>
                </>
              )}
            </label>
            <ol className="m-guide">
              <li>Front</li><li>Left side</li><li>Rear</li><li>Right side</li><li>Odometer</li>
            </ol>
            <label className="m-field"><span>Odometer (km)</span>
              <input inputMode="numeric" value={odometer} onChange={(e) => setOdometer(e.target.value.replace(/\D/g, ""))} placeholder="e.g. 24580" /></label>
            <label className="m-field"><span>Fuel / charge · {fuel}%</span>
              <input type="range" min="0" max="100" step="5" value={fuel} onChange={(e) => setFuel(+e.target.value)} /></label>
            {!video && <p className="m-hint">Demo on a laptop: enter the odometer to continue without a video.</p>}
          </>
        )}

        {/* ---------- 3. AI check ---------- */}
        {/* ---------- Service: capture by dock cameras or phone / tab ---------- */}
        {current === "Capture" && (
          <>
            <div className="m-seg big">
              {Object.entries(CAPTURE).map(([k, label]) => (
                <button key={k} className={method === k ? "on" : ""} onClick={() => { setMethod(k); setPhotos({}); setVideo(null); setAi(null); }}>
                  {k === "dock" ? <Cctv size={16} /> : <Smartphone size={16} />} {k === "dock" ? "Dock cameras" : "Phone / Tab"}
                </button>
              ))}
            </div>
            {method === "dock" ? (
              <div className="m-card m-center">
                <span className="m-capture-icon"><Cctv size={30} /></span>
                <b>{settings.cameras.length} dock cameras</b>
                <p className="muted small">Drive the car onto the dock. The cameras capture every side automatically.</p>
                <button className="m-btn primary" disabled={capturing} onClick={dock}>{capturing ? <><Loader2 className="spin" size={18} /> Capturing…</> : shots ? "Capture again" : "Capture from dock cameras"}</button>
              </div>
            ) : (
              <div className="m-tiles">
                <label className="m-tile"><Camera size={22} /><span>Add photos</span><small>{shots ? `${shots} taken` : "any number"}</small>
                  <input type="file" accept="image/*" capture="environment" multiple hidden onChange={(e) => addPhotos(e.target.files)} /></label>
                <label className="m-tile"><Video size={22} /><span>Record video</span><small>{video ? `${(video.size / 1048576).toFixed(1)} MB ✓` : "optional"}</small>
                  <input type="file" accept="video/*" capture="environment" hidden onChange={(e) => { setVideo(e.target.files[0] || null); setAi(null); }} /></label>
              </div>
            )}
            {method === "phone" && !shots && !video && sample && <button className="m-btn ghost" onClick={() => setPhotos({ "Photo 1": { url: sample }, "Photo 2": { url: sample } })}>Use sample photos (demo)</button>}
            <p className="m-hint">Photos, video or both — at least one.</p>
            {shots > 0 && <div className="m-shots">{Object.entries(photos).map(([k, p]) => <figure key={k}>{p.url ? <img src={p.url} alt={k} /> : <Camera size={18} />}<figcaption>{k}</figcaption></figure>)}</div>}
          </>
        )}

        {current === "AI check" && (
          <>
            {!ai && progress === null && (
              <div className="m-card m-center">
                <span className="m-capture-icon"><Sparkles size={30} /></span>
                <b>Check the video for new damage</b>
                <p className="muted small">The AI compares the vehicle with what is on record. You decide on every finding.</p>
                <button className="m-btn primary" onClick={runAi}>Run AI check</button>
              </div>
            )}
            {progress !== null && (
              <div className="m-card m-center">
                <div className="m-progress"><i style={{ width: `${Math.round((progress < 1 ? progress : 1) * 100)}%` }} className={progress >= 1 ? "busy" : ""} /></div>
                <p>{progress < 1 ? `Uploading video… ${Math.round(progress * 100)}%` : "AI is checking the video…"}</p>
              </div>
            )}
            {ai && (
              <>
                <div className="row-between">
                  <h3 className="m-h">{findings.length ? `${findings.length} finding(s)` : "No damage found"}</h3>
                  {ai.simulated && <span className="m-tag navy">Simulated AI</span>}
                </div>
                {findings.map((f, i) => {
                  const k = knownMatch(f, damages);
                  const d = decisions[i];
                  return (
                    <div key={i} className={`m-card m-finding ${d === true ? "yes" : d === false ? "no" : ""}`}>
                      <div className="m-finding-top">
                        {f.frame ? <img src={mediaUrl(f.frame)} alt="" /> : <span className="m-frame"><Sparkles size={18} /></span>}
                        <div className="m-grow">
                          <b>{f.type} · {f.part}</b>
                          <small>{f.severity}{f.timestamp != null && <> · <Clock size={11} /> {f.timestamp}s</>}</small>
                          <div className="m-conf"><i style={{ width: `${Math.round((f.confidence || 0) * 100)}%` }} /><span>{Math.round((f.confidence || 0) * 100)}%</span></div>
                        </div>
                      </div>
                      {k && <p className="m-known">Already on record — not new damage</p>}
                      <div className="m-seg">
                        <button className={d === false ? "on no" : ""} onClick={() => setDecisions({ ...decisions, [i]: false })}><X size={16} /> Not damage</button>
                        <button className={d === true ? "on yes" : ""} onClick={() => setDecisions({ ...decisions, [i]: true })}><Check size={16} /> Accept</button>
                      </div>
                    </div>
                  );
                })}
                {manual.map((m, i) => (
                  <div key={"m" + i} className="m-card m-line"><span className="m-tag red">Added</span><span className="m-grow"><b>{m.type} · {m.part}</b><small>{m.severity}</small></span></div>
                ))}
                <button className="m-btn ghost" onClick={() => setAdding(true)}><Plus size={18} /> Add damage the AI missed</button>
              </>
            )}
            {error && <p className="m-error">{error} <button className="m-link" onClick={runAi}>Try again</button></p>}
          </>
        )}

        {/* ---------- 4. Sign-off ---------- */}
        {/* ---------- Service: optional customer confirmation ---------- */}
        {current === "Confirm" && (
          <>
            <div className="m-card m-facts">
              <div><span>Captured by</span><b>{CAPTURE[method]}</b></div>
              <div><span>Photos / video</span><b>{shots} photo(s){video ? " + video" : ""}</b></div>
              <div><span>Already on record</span><b>{known.length || "None"}</b></div>
              <div><span>{svc.compare ? "New damage" : "Pre-existing recorded now"}</span><b className={accepted.length && svc.compare ? "red" : ""}>{accepted.length || "None"}</b></div>
              <div><span>Report to customer</span><b>{settings.send[type] === "auto" ? "Automatic" : "Manual"}</b></div>
            </div>
            <p className="m-label">Customer confirmation (optional)</p>
            <div className="m-chips wrap">{Object.entries(CONFIRM).map(([k, l]) => <button key={k} className={how === k ? "on" : ""} onClick={() => setHow(k)}>{l}</button>)}</div>
            {how === "otp" && <label className="m-field"><span>OTP from {v.customer}'s phone</span>
              <input className="m-otp" inputMode="numeric" maxLength={4} value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))} placeholder="••••" />
              <small className="muted">Demo OTP: {OTP}</small></label>}
            {how === "whatsapp" && <p className="m-hint">Photos and report go to {v.customer} on WhatsApp ({v.phone}). That is the customer's proof.</p>}
            {error && <p className="m-error">{error}</p>}
          </>
        )}

        {current === "Sign-off" && (
          <>
            <div className="m-card m-facts">
              <div><span>Video</span><b>{video ? "Recorded" : "—"}</b></div>
              <div><span>Odometer</span><b>{odometer ? `${odometer} km` : "—"}</b></div>
              <div><span>Fuel</span><b>{fuel}%</b></div>
              <div><span>Known damage</span><b>{known.length || "None"}</b></div>
              <div><span>{isReturn ? "New damage" : "Noted before handover"}</span><b className={accepted.length ? "red" : ""}>{accepted.length || "None"}</b></div>
            </div>
            {accepted.map((f, i) => <p key={i} className="m-hint">• {f.type} · {f.part}</p>)}
            <label className="m-field"><span>{scenario.fleetLifecycle === "fleet" ? "Guest / chauffeur name" : "Customer name"}</span>
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" /></label>
            <label className="m-field"><span>OTP from customer's phone</span>
              <input className="m-otp" inputMode="numeric" maxLength={4} value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))} placeholder="••••" />
              <small className="muted">Demo OTP: {OTP}</small></label>
            {otp.length === 4 && otp !== OTP && <p className="m-error">Wrong OTP.</p>}
            {error && <p className="m-error">{error}</p>}
          </>
        )}
      </div>

      <footer className="m-footer">
        {current === "Confirm" ? (
          <button className="m-btn primary" disabled={(how === "otp" && otp !== OTP) || busy} onClick={seal}>
            {busy ? (progress !== null ? `Uploading ${Math.round(progress * 100)}%…` : "Sealing…") : `Seal ${svc.short.toLowerCase()} inspection`}
          </button>
        ) : current === "Sign-off" ? (
          <button className="m-btn primary" disabled={!name.trim() || otp !== OTP || busy} onClick={seal}>
            {busy ? (progress !== null ? `Uploading ${Math.round(progress * 100)}%…` : "Sealing…") : "Confirm & seal handover"}
          </button>
        ) : (
          <button className="m-btn primary" disabled={!canNext} onClick={() => setStep(step + 1)}>Continue</button>
        )}
      </footer>

      {adding && <AddDamage vehicle={v} onClose={() => setAdding(false)} onAdd={(d) => { setManual([...manual, d]); setAdding(false); }} />}
    </div>
  );
}

// Bottom sheet to add damage by hand (part, type, severity, note)
function AddDamage({ vehicle, onClose, onAdd }) {
  const [d, setD] = useState({ part: partsFor(vehicle)[0], type: "Scratch", severity: "Minor", note: "", source: "manual" });
  return (
    <Sheet title="Add damage" onClose={onClose}>
      <p className="m-label">Where?</p>
      <DamageMap vehicle={vehicle} damages={[]} highlight={d} compact />
      <label className="m-field"><span>Part</span>
        <select value={d.part} onChange={(e) => setD({ ...d, part: e.target.value })}>{partsFor(vehicle).map((p) => <option key={p}>{p}</option>)}</select></label>
      <p className="m-label">Type</p>
      <div className="m-chips wrap">{DAMAGE_TYPES.map((t) => <button key={t} className={d.type === t ? "on" : ""} onClick={() => setD({ ...d, type: t })}>{t}</button>)}</div>
      <p className="m-label">Severity</p>
      <div className="m-seg">{SEVERITIES.map((s) => <button key={s} className={d.severity === s ? "on yes" : ""} onClick={() => setD({ ...d, severity: s })}>{s}</button>)}</div>
      <label className="m-field"><span>Note (optional)</span><input value={d.note} onChange={(e) => setD({ ...d, note: e.target.value })} placeholder="e.g. 5 cm scratch near handle" /></label>
      <button className="m-btn primary" onClick={() => onAdd(d)}>Add damage</button>
    </Sheet>
  );
}
