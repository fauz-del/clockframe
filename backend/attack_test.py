import subprocess, sys
from app.services.shield_engine import process_video_frames
from app.services.verify_engine import verify_video_watermark
from app.services.ffmpeg_handler import FFMPEG_BIN, finalize_mux_and_metadata, normalize_for_processing

def ff(src, out, *args):
    subprocess.run([FFMPEG_BIN, "-y", "-loglevel", "error", "-i", src, *args, out], check=True)

def check(name, path):
    r = verify_video_watermark(path, [cid])
    print(f"{name:12} {r['confidence']}%  {'MATCH' if r['matched'] else 'NO MATCH'}")

cid = "cf_test1234"
normalize_for_processing(sys.argv[1], "t_norm.mp4")
process_video_frames("t_norm.mp4", "t_silent.mp4", "t_diag.jpg", cid)
finalize_mux_and_metadata("t_silent.mp4", sys.argv[1], "t_final.mp4", cid, "@test", False)

check("unprotected", "t_norm.mp4")
check("untouched", "t_final.mp4")
for name, args in {
    "compressed": ["-crf", "28"],
    "resized": ["-vf", "scale=540:-2"],
    "cropped 8px": ["-vf", "crop=iw-16:ih-16"],
    "cropped 5%": ["-vf", "crop=iw*0.95:ih*0.95"],
}.items():
    ff("t_final.mp4", "sample.mp4", *args)
    check(name, "sample.mp4")