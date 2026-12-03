"""Check that adapter.py returns the right format.   Usage: python ai_model/test_adapter.py video.mp4"""
import json, os, sys, time

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from ai_model.adapter import analyze_video

if len(sys.argv) < 2:
    sys.exit("Usage: python ai_model/test_adapter.py path/to/video.mp4")

start = time.time()
result = analyze_video(sys.argv[1])
print(json.dumps(result, indent=2))
print(f"\nProcessed in {time.time() - start:.1f}s")

errors = []
if not isinstance(result, list):
    errors.append("analyze_video must return a list")
else:
    for i, d in enumerate(result):
        for key in ("part", "type"):
            if not isinstance(d, dict) or not d.get(key):
                errors.append(f"damage #{i}: missing '{key}'")
        if isinstance(d, dict) and d.get("frame_path") and not os.path.exists(d["frame_path"]):
            errors.append(f"damage #{i}: frame_path does not exist: {d['frame_path']}")
print("\nFORMAT OK - ready for the backend" if not errors else "\nFORMAT ERRORS:\n- " + "\n- ".join(errors))
