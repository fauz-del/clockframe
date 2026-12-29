import time
from app.services.ffmpeg_handler import (
    probe_video_metadata,
    normalize_for_processing,
    finalize_mux_and_metadata,
)
from app.services.shield_engine import process_video_frames

start = time.time()
meta = probe_video_metadata("sample_10s.mp4")
print("Probed:", meta)

normalize_for_processing("sample_10s.mp4", "norm.mp4")
stats = process_video_frames(
    "norm.mp4",
    "silent_out.mp4",
    "diag_preview.jpg",
    cert_id="cf_test1234",
    strength="balanced",
)
print("Shield stats:", stats)

finalize_mux_and_metadata(
    "silent_out.mp4",
    "sample_10s.mp4",
    "final_shielded.mp4",
    cert_id="cf_test1234",
    creator_handle="@fauzie_dev",
    has_audio=meta["has_audio"],
)
print(f"Done in {round(time.time() - start, 2)}s! Check final_shielded.mp4 and diag_preview.jpg")
