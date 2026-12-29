import hashlib
import cv2
import numpy as np
from scipy.fft import dctn, idctn
from typing import Callable, Optional

STRENGTH_CONFIG = {
    "light": {"edge_shift": 2.0, "dct_alpha": 14.0},
    "balanced": {"edge_shift": 3.5, "dct_alpha": 22.0},
    "heavy": {"edge_shift": 5.0, "dct_alpha": 32.0},
}

def cert_id_to_bits(cert_id: str, length: int = 64) -> np.ndarray:
    """Converts a certificate slug (e.g. cf_89a2f1c4) into a deterministic 64-bit array."""
    raw_bytes = cert_id.encode("utf-8")
    bits = []
    for byte in raw_bytes:
        for i in range(8):
            bits.append((byte >> i) & 1)
    while len(bits) < length:
        bits.extend(bits)
    return np.array(bits[:length], dtype=np.int32)

def embed_dct_watermark_on_y(
    y_channel: np.ndarray, bits: np.ndarray, alpha: float
) -> np.ndarray:
    """Vectorized 2D-DCT watermark embedding across all 8x8 luminance blocks at once."""
    h, w = y_channel.shape
    bh, bw = h // 8, w // 8
    y_float = y_channel[: bh * 8, : bw * 8].astype(np.float32)

    blocks = y_float.reshape(bh, 8, bw, 8).swapaxes(1, 2)
    dct_blocks = dctn(blocks, axes=(2, 3), norm="ortho")

    num_blocks = bh * bw
    tiled_bits = np.resize(bits, num_blocks).reshape(bh, bw)

    c1 = dct_blocks[:, :, 4, 3]
    c2 = dct_blocks[:, :, 3, 4]
    mid = (c1 + c2) / 2.0

    mask_1 = (tiled_bits == 1) & ((c1 - c2) < alpha)
    c1 = np.where(mask_1, mid + (alpha / 2.0) + 1.0, c1)
    c2 = np.where(mask_1, mid - (alpha / 2.0) - 1.0, c2)

    mask_0 = (tiled_bits == 0) & ((c2 - c1) < alpha)
    c2 = np.where(mask_0, mid + (alpha / 2.0) + 1.0, c2)
    c1 = np.where(mask_0, mid - (alpha / 2.0) - 1.0, c1)

    dct_blocks[:, :, 4, 3] = c1
    dct_blocks[:, :, 3, 4] = c2

    idct_blocks = idctn(dct_blocks, axes=(2, 3), norm="ortho")
    reconstructed = idct_blocks.swapaxes(1, 2).reshape(bh * 8, bw * 8)

    result = y_channel.copy().astype(np.float32)
    result[: bh * 8, : bw * 8] = reconstructed
    return np.clip(result, 0, 255).astype(np.uint8)

def apply_temporal_edge_jitter(
    frame_bgr: np.ndarray,
    frame_idx: int,
    shift_intensity: float,
    checker: np.ndarray,
) -> tuple[np.ndarray, np.ndarray]:
    """Layer 1: Alternating-phase perturbations along Canny silhouette boundaries."""
    gray = cv2.cvtColor(frame_bgr, cv2.COLOR_BGR2GRAY)
    edges = cv2.Canny(gray, 80, 180)
    kernel = np.ones((3, 3), np.uint8)
    edge_zone = cv2.dilate(edges, kernel, iterations=1)

    phase = 1.0 if frame_idx % 2 == 0 else -1.0
    perturbation = (edge_zone.astype(np.float32) / 255.0) * checker * phase * shift_intensity

    frame_float = frame_bgr.astype(np.float32)
    frame_float += perturbation[:, :, np.newaxis]
    perturbed_bgr = np.clip(frame_float, 0, 255).astype(np.uint8)

    diag = np.zeros_like(frame_bgr)
    diag[:, :, 2] = edge_zone
    diag[:, :, 0] = (edge_zone * 0.4).astype(np.uint8)

    return perturbed_bgr, diag

def process_video_frames(
    input_video_path: str,
    silent_output_path: str,
    diagnostic_image_path: str,
    cert_id: str,
    strength: str = "balanced",
    progress_callback: Optional[Callable[[int], None]] = None,
) -> dict:
    """Runs Layer 1 (Edge Jitter) on every frame and Layer 2 (DCT Watermark) every 5th frame."""
    cfg = STRENGTH_CONFIG.get(strength, STRENGTH_CONFIG["balanced"])
    bits = cert_id_to_bits(cert_id)

    cap = cv2.VideoCapture(input_video_path)
    if not cap.isOpened():
        raise ValueError("Could not open input video stream.")

    fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT)) or 1

    width_8 = (width // 8) * 8
    height_8 = (height // 8) * 8

    # Precompute checkerboard grid once for fast per-frame execution
    yy, xx = np.indices((height_8, width_8))
    checker = np.where((xx + yy) % 2 == 0, 1.0, -1.0).astype(np.float32)

    fourcc = cv2.VideoWriter_fourcc(*"mp4v")
    out = cv2.VideoWriter(silent_output_path, fourcc, fps, (width_8, height_8))

    frame_idx = 0
    diag_saved = False
    target_diag_frame = min(15, max(1, total_frames // 3))

    while True:
        ret, frame = cap.read()
        if not ret:
            break

        if frame.shape[1] != width_8 or frame.shape[0] != height_8:
            frame = cv2.resize(frame, (width_8, height_8))

        shielded_frame, diag_map = apply_temporal_edge_jitter(
            frame, frame_idx, cfg["edge_shift"], checker
        )

        if frame_idx == target_diag_frame and not diag_saved:
            blended_diag = cv2.addWeighted(frame, 0.35, diag_map, 0.85, 0)
            cv2.imwrite(diagnostic_image_path, blended_diag)
            diag_saved = True

        if frame_idx % 5 == 0:
            ycrcb = cv2.cvtColor(shielded_frame, cv2.COLOR_BGR2YCrCb)
            y, cr, cb = cv2.split(ycrcb)
            y_watermarked = embed_dct_watermark_on_y(y, bits, cfg["dct_alpha"])
            shielded_frame = cv2.cvtColor(
                cv2.merge([y_watermarked, cr, cb]), cv2.COLOR_YCrCb2BGR
            )

        out.write(shielded_frame)
        frame_idx += 1

        if progress_callback and frame_idx % 10 == 0:
            pct = min(85, int((frame_idx / total_frames) * 75) + 10)
            progress_callback(pct)

    cap.release()
    out.release()

    return {
        "frames_processed": frame_idx,
        "resolution": f"{width_8}x{height_8}",
        "fps": round(fps, 2),
    }

def cert_id_to_bits(cert_id: str, length: int = 64) -> np.ndarray:
    """Hashes the whole certificate ID into a deterministic 64-bit array."""
    digest = hashlib.sha256(cert_id.encode("utf-8")).digest()
    bits = np.unpackbits(np.frombuffer(digest, dtype=np.uint8))
    return bits[:length].astype(np.int32)