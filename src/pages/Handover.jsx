// =========================================================
// HANDOVER / INSPECTION WIZARD
//   Rental / Hotel / Bikes : Photos → Details → (AI check, only on Receive) → Sign-off & seal
//   Service station        : Capture (dock cameras or phone/tab) → AI check (every stage) → Confirm (OTP / WhatsApp / none)
// URL: /handover/:id/:type   type = pickup | return | checkin | arrival | delivery | drop
// =========================================================
import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { useScenario, useStore } from "../logic/store.jsx";
import { LIFECYCLES, lifecycleOf } from "../logic/lifecycle.js";
import { anglesFor, checklistFor } from "../data/checklists.js";
import CaptureStep from "../components/handover/CaptureStep.jsx";
import DetailsStep from "../components/handover/DetailsStep.jsx";
import AiCheckStep from "../components/handover/AiCheckStep.jsx";
import SignOffStep from "../components/handover/SignOffStep.jsx";
import { detectDamage } from "../ai/detectDamage.js";
import KnownDamage from "../components/handover/KnownDamage.jsx";
import { onVehicle } from "../logic/damage.js";
import { actionLabel } from "../logic/handover.js";
import { STAGES, settingsOf, CAPTURE } from "../logic/service.js";
import { ServiceCapture, ServiceConfirm, ReportActions } from "../components/service.jsx";
import { pop } from "../animations/motion.js";

export default function Handover() {
  const { id, type } = useParams();
  const { scenario, user, vehicles, damages } = useScenario();
  const { state, actions } = useStore();
  const navigate = useNavigate();

  const vehicle = vehicles.find((v) => v.id === id);
  const svc = scenario.fleetLifecycle === "service" ? STAGES[type] : null;
  const settings = settingsOf(state);
  const [step, setStep] = useState(0);
  const [photos, setPhotos] = useState({});
  const [video, setVideo] = useState(null);
  const [method, setMethod] = useState(svc ? settings.capture[type] : null);
  const [manual, setManual] = useState([]); // damage added by staff by hand
  const [details, setDetails] = useState({ odometer: "", fuel: 50, helmets: 2, checks: [] });
  const [aiResult, setAiResult] = useState(null);
  const [decisions, setDecisions] = useState({});
  const [sealedId, setSealedId] = useState(null);

  if (!vehicle) return <p className="empty">Vehicle not found.</p>;

  // Status after the handover comes from the lifecycle table (service: logic/service.js)
  const lifecycle = LIFECYCLES[lifecycleOf(vehicle, scenario)];
  const nextStatus = Object.values(lifecycle).flat().find((a) => a.handover === type)?.to;

  const needsAi = svc ? true : type === "return";
  const steps = svc ? ["Capture", "AI check", "Confirm"] : ["Photos", "Details", ...(needsAi ? ["AI check"] : []), "Sign-off"];
  const angles = anglesFor(vehicle);
  const known = damages.filter((d) => d.vehicleId === vehicle.id && onVehicle(d));
  const accepted = [...(aiResult?.findings || []).filter((_, i) => decisions[i] === true), ...manual];
  const captured = Object.keys(photos).length > 0 || !!video;

  // Is the current step complete enough to continue?
  const canNext = {
    Photos: Object.keys(photos).length === angles.length,
    Capture: captured,
    Details: true,
    "AI check": aiResult && aiResult.findings.every((_, i) => decisions[i] !== undefined),
  }[steps[step]];

  const seal = async (signedBy, confirm) => {
    // Evidence files: already uploaded by the AI check, otherwise upload now
    let media = aiResult;
    if (!media && (video || Object.values(photos).some((p) => p.file))) {
      try { media = await detectDamage({ vehicle, photos, video, skipAi: true }); }
      catch (e) { return alert("Upload failed: " + e.message); }
    }
    const newId = actions.completeHandover({
      vehicle, type, to: nextStatus, signedBy, user, findings: accepted,
      details: { photos: Object.keys(photos).length, odometer: details.odometer, fuel: details.fuel, checks: details.checks.length,
        video: media?.video || null, files: media?.photos || {},
        ...(svc && { method, confirm, shots: Object.entries(photos).filter(([, p]) => !p.file && p.url).map(([k, p]) => ({ label: k, url: p.url })) }) },
    });
    setSealedId(newId);
  };

  if (sealedId) {
    const fresh = vehicles.find((v) => v.id === sealedId) || vehicle;
    return (
      <motion.div className="card sealed" {...pop}>
        <ShieldCheck size={44} />
        <h1>{svc ? `${svc.label} sealed` : "Handover sealed"}</h1>
        <p className="muted">
          {svc ? `${Object.keys(photos).length} photo(s)${video ? " + video" : ""} saved.` : `${angles.length} photos, readings and sign-off saved.`}
          {accepted.length > 0
            ? svc && !svc.compare ? ` ${accepted.length} existing mark(s) recorded as pre-existing.` : ` ${accepted.length} damage record(s) sent to the manager.`
            : " No new damage."}
        </p>
        {svc && <ReportActions visit={fresh} stage={type} user={user} settings={settings} />}
        <button className="btn primary" onClick={() => navigate(`/vehicles/${sealedId}`)}>View {svc ? "visit" : "vehicle record"}</button>
      </motion.div>
    );
  }

  return (
    <div className="handover">
      <Link to={`/vehicles/${id}`} className="back"><ArrowLeft size={16} /> Cancel</Link>
      <p className="eyebrow">{vehicle.model} · {vehicle.reg}{vehicle.jobNo ? ` · ${vehicle.jobNo}` : ""}</p>
      <h1>{actionLabel(type, scenario)}</h1>
      {svc && <p className="muted">{svc.compare ? `Compared with the previous inspection — anything new is checked by the Workshop Manager (${svc.blame.toLowerCase()}).` : "The AI marks damage that is already on the car. Accepted marks are recorded as pre-existing — the customer's proof and yours."}</p>}

      <ol className="stepper">
        {steps.map((s, i) => <li key={s} className={i === step ? "on" : i < step ? "done" : ""}><b>{i + 1}</b> {s}</li>)}
      </ol>

      <AnimatePresence mode="wait">
        <motion.section key={step} className="card step-card" initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.2 }}>
          {(steps[step] === "Photos" || steps[step] === "Capture") && <KnownDamage vehicle={vehicle} known={known} manual={manual} setManual={setManual} type={svc ? (svc.compare ? "return" : "pickup") : type} />}
          {steps[step] === "Photos" && <CaptureStep angles={angles} photos={photos} setPhotos={setPhotos} video={video} setVideo={setVideo} sampleUrl={vehicle.image ? `/vehicles/${vehicle.image}.jpg` : null} />}
          {steps[step] === "Capture" && <ServiceCapture vehicle={vehicle} stage={type} settings={settings} method={method} setMethod={setMethod} photos={photos} setPhotos={setPhotos} video={video} setVideo={setVideo} />}
          {steps[step] === "Details" && <DetailsStep vehicle={vehicle} checklist={checklistFor(vehicle)} details={details} setDetails={setDetails} />}
          {steps[step] === "AI check" && <AiCheckStep vehicle={vehicle} photos={photos} video={video} known={known} manual={manual} result={aiResult} setResult={setAiResult} decisions={decisions} setDecisions={setDecisions} />}
          {steps[step] === "Sign-off" && (
            <SignOffStep
              defaultName={type === "pickup" ? "" : vehicle.customer}
              onSeal={seal}
              summary={{
                Photos: `${Object.keys(photos).length} angles`,
                Video: video ? "Walk-around recorded" : "—",
                Odometer: details.odometer ? `${details.odometer} km` : "—",
                Fuel: `${details.fuel}%`,
                Checklist: `${details.checks.length} of ${checklistFor(vehicle).length} OK`,
                "Known damage (unchanged)": known.length ? `${known.length} on record` : "None",
                [type === "pickup" ? "Damage noted before handover" : "New damage"]: accepted.length ? accepted.map((f) => `${f.type} · ${f.part}`).join(", ") : "None",
              }}
            />
          )}
          {steps[step] === "Confirm" && (
            <ServiceConfirm vehicle={vehicle} stage={type} settings={settings}
              onSeal={(confirm) => seal(vehicle.customer, confirm)}
              summary={{
                Captured: `${CAPTURE[method]} · ${Object.keys(photos).length} photo(s)${video ? " + video" : ""}`,
                "Already on record": known.length ? `${known.length} mark(s)` : "None",
                [svc?.compare ? "New damage" : "Pre-existing marks recorded now"]: accepted.length ? accepted.map((f) => `${f.type} · ${f.part}`).join(", ") : "None",
                "Report to customer": settings.send[type] === "auto" ? `Automatic (${settings.channel})` : "Manual — send when required",
              }}
            />
          )}
        </motion.section>
      </AnimatePresence>

      <div className="row-between step-nav">
        <button className="btn ghost" disabled={step === 0} onClick={() => setStep(step - 1)}>Back</button>
        {step < steps.length - 1 && <button className="btn primary" disabled={!canNext} onClick={() => setStep(step + 1)}>Continue</button>}
      </div>
    </div>
  );
}
