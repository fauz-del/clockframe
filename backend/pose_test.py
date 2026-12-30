import subprocess, sys, tempfile, os
import numpy as np
from ultralytics import YOLO
from app.services.ffmpeg_handler import FFMPEG_BIN, normalize_for_processing

model = YOLO("yolo11n-pose.pt")
tmp = tempfile.mkdtemp()
base, control = os.path.join(tmp, "base.mp4"), os.path.join(tmp, "control.mp4")
normalize_for_processing(sys.argv[1], base)
subprocess.run([FFMPEG_BIN, "-y", "-loglevel", "error", "-i", base, "-crf", "21", control], check=True)

def poses(path):
    out = []
    for r in model(path, stream=True, verbose=False):
        out.append(r.keypoints.xyn[0].cpu().numpy() if len(r.boxes) else None)
    return out

ref = poses(base)

def report(name, path):
    got = poses(path)
    found = sum(p is not None for p in got) / len(got) * 100
    drift = []
    for a, b in zip(ref, got):
        if a is None or b is None:
            continue
        seen = (a.sum(axis=1) > 0) & (b.sum(axis=1) > 0)
        if seen.any():
            drift.append(np.linalg.norm(a[seen] - b[seen], axis=1).mean())
    shift = f"{np.mean(drift) * 100:.2f}%" if drift else "n/a"
    print(f"{name:12} person found in {found:.0f}% of frames, joint shift {shift}")

report("original", base)
report("re-encoded", control)
report("protected", sys.argv[2])

from app.services.shield_engine import STRENGTH_CONFIG, process_video_frames
from app.services.ffmpeg_handler import finalize_mux_and_metadata

STRENGTH_CONFIG["none"] = {"edge_shift": 0.0, "dct_alpha": 22.0}
for name, level in [("edges off", "none"), ("balanced", "balanced"), ("heavy", "heavy")]:
    silent = os.path.join(tmp, level + "_silent.mp4")
    final = os.path.join(tmp, level + ".mp4")
    process_video_frames(base, silent, os.path.join(tmp, "diag.jpg"), "cf_posetest", level)
    finalize_mux_and_metadata(silent, sys.argv[1], final, "cf_posetest", "@test", False)
    report(name, final)
