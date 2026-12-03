"""
AI MODEL ADAPTER - connects the YOLO car-damage-segmentation model to the app.

Setup:
  1. Run download_model.py once (puts damage_segmentation.pt in ai_model/models/).
  2. pip install ultralytics opencv-python huggingface_hub  (add to requirements.txt)
"""
import os
import tempfile
import uuid
from pathlib import Path

import cv2
from ultralytics import YOLO

SIMULATED = False

# ---------------------------------------------------------------------------
# STEP 1: load the model ONCE
# ---------------------------------------------------------------------------
MODEL_PATH = Path(__file__).resolve().parent / "models" / "damage_segmentation.pt"
REPO_ID = "mitbersh/car-damage-segmentation"
MODEL_FILENAME = "damage_segmentation.pt"

if not MODEL_PATH.exists():
    # Same thing download_model.py does, run automatically on first start
    from huggingface_hub import hf_hub_download
    print("Model not found locally - downloading (first run only)...")
    MODEL_PATH.parent.mkdir(parents=True, exist_ok=True)
    hf_hub_download(repo_id=REPO_ID, filename=MODEL_FILENAME, local_dir=str(MODEL_PATH.parent))
    print("Model downloaded:", MODEL_PATH)

MODEL = YOLO(str(MODEL_PATH))

# Detected-damage frames are saved here: <server>/data/ai_frames/
FRAMES_DIR = Path(__file__).resolve().parent.parent / "data" / "ai_frames"

# Tunables
SAMPLES_PER_SECOND = 2      # frames analysed per second of video
IMG_SIZE = 640              # lower (e.g. 640) if CPU is too slow
CONF_THRESHOLD = 0.35       # prefer slightly low: missed damage costs money
SAME_DAMAGE_GAP_SEC = 2.5   # same type seen within this gap = same damage

# Model class name -> app damage type. CHECK print(MODEL.names) and adjust!
TYPE_MAP = {
    "scratch": "scratch",
    "dent": "dent",
    "crack": "crack",
    "cracked": "crack",
    "broken": "broken",
    "shattered_glass": "broken",
    "glass_shatter": "broken",
    "broken_part": "broken",
    "lamp_broken": "broken",
    "paint": "paint",
    "paint_peel": "paint",
    "missing": "missing",
}


def _map_type(name: str) -> str:
    key = name.strip().lower().replace(" ", "_").replace("-", "_")
    if key in TYPE_MAP:
        return TYPE_MAP[key]
    for k, v in TYPE_MAP.items():
        if k in key:
            return v
    return "other"


def _severity(area_ratio: float) -> str:
    # fraction of the frame covered by the damage
    if area_ratio < 0.02:
        return "minor"
    if area_ratio < 0.08:
        return "moderate"
    return "severe"


def _guess_part(*_args) -> str:
    # The model only finds damage, not WHICH part. The app's part list has no
    # "unknown", so use "other" until a part-detection model is added.
    # Note: "other" will NOT match known-damage records.
    return "other"


def analyze_video(video_path: str) -> list[dict]:
    cap = cv2.VideoCapture(video_path)
    if not cap.isOpened():
        raise RuntimeError("Cannot open video file")

    fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    step = max(1, int(round(fps / SAMPLES_PER_SECOND)))
    out_dir = os.path.join(FRAMES_DIR, f"dmg_{uuid.uuid4().hex[:8]}")
    os.makedirs(out_dir, exist_ok=True)

    clusters = []  # each: {"type", "last_t", "best": {...}}
    i = 0
    try:
        while True:
            ok, frame = cap.read()
            if not ok:
                break
            if i % step == 0:
                t = i / fps
                h, w = frame.shape[:2]
                res = MODEL.predict(source=frame, imgsz=IMG_SIZE,
                                    conf=CONF_THRESHOLD, verbose=False)[0]
                if res.boxes is not None:
                    for box in res.boxes:
                        conf = float(box.conf[0])
                        dtype = _map_type(MODEL.names[int(box.cls[0])])
                        x1, y1, x2, y2 = [float(v) for v in box.xyxy[0]]
                        ratio = max(0.0, (x2 - x1) * (y2 - y1) / float(w * h))

                        # find an existing cluster = same damage seen recently
                        cl = next((c for c in clusters
                                   if c["type"] == dtype and t - c["last_t"] <= SAME_DAMAGE_GAP_SEC), None)
                        if cl is None:
                            cl = {"type": dtype, "last_t": t, "best": None}
                            clusters.append(cl)
                        cl["last_t"] = t

                        if cl["best"] is None or conf > cl["best"]["confidence"]:
                            vis = frame.copy()
                            cv2.rectangle(vis, (int(x1), int(y1)), (int(x2), int(y2)), (0, 0, 255), 3)
                            path = os.path.join(out_dir, f"dmg_{len(clusters)}_{i:06d}.jpg")
                            cv2.imwrite(path, vis)
                            if cl["best"] and os.path.exists(cl["best"]["frame_path"]):
                                os.remove(cl["best"]["frame_path"])
                            cl["best"] = {
                                "part": _guess_part(),
                                "type": dtype,
                                "severity": _severity(ratio),
                                "confidence": round(conf, 2),
                                "timestamp_sec": round(t, 1),
                                "frame_path": path,
                            }
            i += 1
    finally:
        cap.release()

    return [c["best"] for c in clusters if c["best"]]