// Step 1 — guided photo capture. One tile per required angle.
// On a phone, tapping a tile opens the rear camera.
// The walk-around video is what the AI model checks (server/ai_model/adapter.py).
import { Camera, Check, Video } from "lucide-react";

export default function CaptureStep({ angles, photos, setPhotos, sampleUrl, video, setVideo }) {
  const capture = (angle, file) => setPhotos({ ...photos, [angle]: { file, url: URL.createObjectURL(file) } });

  // Demo helper: fill missing angles with a sample frame
  const fillSamples = () => {
    const filled = { ...photos };
    angles.forEach((a) => { if (!filled[a]) filled[a] = { url: sampleUrl, sample: true }; });
    setPhotos(filled);
  };

  const done = Object.keys(photos).length;
  return (
    <>
      <div className="row-between">
        <p className="muted">Capture every angle in order. <strong>{done} of {angles.length}</strong> done.</p>
        <button className="btn ghost sm" onClick={fillSamples}>Use sample frames (demo)</button>
      </div>
      <div className="progress"><span style={{ width: `${(done / angles.length) * 100}%` }} /></div>

      <label className={`angle ${video ? "done" : ""}`} style={{ margin: "12px 0", aspectRatio: "auto", minHeight: 64 }}>
        <input type="file" accept="video/*" capture="environment" hidden onChange={(e) => e.target.files[0] && setVideo(e.target.files[0])} />
        <Video size={22} />
        <span className="angle-label">
          {video ? <><Check size={12} /> Walk-around video · {(video.size / 1048576).toFixed(1)} MB</> : "Record walk-around video (under 60 s) — used by the AI check"}
        </span>
      </label>

      <div className="angle-grid">
        {angles.map((angle, i) => {
          const p = photos[angle];
          return (
            <label key={angle} className={`angle ${p ? "done" : ""}`}>
              <input type="file" accept="image/*" capture="environment" hidden onChange={(e) => e.target.files[0] && capture(angle, e.target.files[0])} />
              {p?.url ? <img src={p.url} alt={angle} /> : <Camera size={22} />}
              {p?.sample && <span className="sample-tag">SAMPLE</span>}
              <span className="angle-label">{p ? <Check size={12} /> : <b>{i + 1}</b>} {angle}</span>
            </label>
          );
        })}
      </div>
    </>
  );
}
