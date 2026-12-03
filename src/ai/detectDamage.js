// =========================================================
// AI DAMAGE DETECTION — sends the handover video / photos to the server.
// The real model is plugged in on the server: server/ai_model/adapter.py (only that file).
//
// RETURNS
//   { simulated, video, photos, findings: [{ angle, part, type, severity, confidence, x, y, timestamp?, frame? }] }
//   video / photos = stored file names (kept on the sealed handover as evidence)
//   skipAi = true -> only store the evidence (pickup handover)
// =========================================================
import { api } from "../logic/api.js";

export async function detectDamage({ vehicle, photos, video, skipAi = false }) {
  const form = new FormData();
  form.append("vehicle", JSON.stringify({ category: vehicle.category, model: vehicle.model }));
  form.append("angles", JSON.stringify(Object.keys(photos)));
  if (video) form.append("video", video);
  Object.entries(photos).forEach(([angle, p]) => p.file && form.append(angle, p.file));
  if (skipAi) form.append("skip_ai", "1");
  return api("/api/ai/detect", { method: "POST", body: form });
}
