import re
import subprocess
import imageio_ffmpeg

FFMPEG_BIN = imageio_ffmpeg.get_ffmpeg_exe()


def probe_video_metadata(video_path: str) -> dict:
    """Uses ffmpeg binary to read duration and audio presence without needing ffprobe."""
    cmd = [FFMPEG_BIN, "-i", video_path]
    result = subprocess.run(cmd, capture_output=True, text=True)
    stderr = result.stderr

    if "Invalid data found" in stderr or "No such file" in stderr:
        raise RuntimeError("Invalid or missing video file.")

    # Parse Duration: HH:MM:SS.ms
    dur_match = re.search(r"Duration:\s*(\d+):(\d+):(\d+\.\d+)", stderr)
    duration = 0.0
    if dur_match:
        hours, mins, secs = map(float, dur_match.groups())
        duration = hours * 3600 + mins * 60 + secs

    has_audio = "Audio:" in stderr
    return {"duration": round(duration, 2), "has_audio": has_audio}


def normalize_for_processing(raw_path: str, normalized_path: str) -> None:
    """
    Downscales videos wider than 720p and caps at 30fps so free-tier
    CPUs process clips reliably in seconds.
    """
    cmd = [
        FFMPEG_BIN,
        "-y",
        "-i",
        raw_path,
        "-vf",
        "scale='min(720,iw)':-2,fps=30",
        "-c:v",
        "libx264",
        "-preset",
        "veryfast",
        "-crf",
        "20",
        "-an",
        normalized_path,
    ]
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def finalize_mux_and_metadata(
    silent_shielded_path: str,
    original_raw_path: str,
    final_output_path: str,
    cert_id: str,
    creator_handle: str,
    has_audio: bool,
) -> None:
    """
    Layer 3: Strips sensitive device EXIF metadata, injects CloakFrame provenance
    manifest tags, encodes web-ready H.264, and copies original audio if present.
    """
    comment_tag = (
        f"CloakFrame-Protected | CertID:{cert_id} | Owner:{creator_handle} | Policy:No-AI-Training"
    )

    cmd = [FFMPEG_BIN, "-y", "-i", silent_shielded_path]
    if has_audio:
        cmd.extend(["-i", original_raw_path])

    cmd.extend(["-map", "0:v:0"])
    if has_audio:
        cmd.extend(["-map", "1:a:0?", "-c:a", "aac", "-b:a", "128k"])

    cmd.extend(
        [
            "-c:v",
            "libx264",
            "-preset",
            "fast",
            "-crf",
            "21",
            "-pix_fmt",
            "yuv420p",
            "-map_metadata",
            "-1",
            "-metadata",
            f"comment={comment_tag}",
            "-metadata",
            f"artist={creator_handle}",
            "-movflags",
            "+faststart",
            final_output_path,
        ]
    )

    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
