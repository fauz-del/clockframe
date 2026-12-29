import cv2
import imagehash
import numpy as np
from PIL import Image
from scipy.fft import dctn
from app.services.shield_engine import cert_id_to_bits


def compute_video_phash(video_path: str) -> str:
    """Computes a perceptual hash from the middle frame of a video as a backup fingerprint."""
    cap = cv2.VideoCapture(video_path)
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT)) or 1
    cap.set(cv2.CAP_PROP_POS_FRAMES, total_frames // 2)
    ret, frame = cap.read()
    cap.release()

    if not ret:
        return ""

    rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
    pil_img = Image.fromarray(rgb)
    return str(imagehash.phash(pil_img))


def extract_dct_bits_from_frame(y_channel: np.ndarray, bit_length: int = 64) -> np.ndarray:
    """Extracts majority-voted 64-bit watermark signature from 8x8 luminance DCT blocks."""
    h, w = y_channel.shape
    bh, bw = h // 8, w // 8
    y_float = y_channel[: bh * 8, : bw * 8].astype(np.float32)

    blocks = y_float.reshape(bh, 8, bw, 8).swapaxes(1, 2)
    dct_blocks = dctn(blocks, axes=(2, 3), norm="ortho")

    c1 = dct_blocks[:, :, 4, 3].flatten()
    c2 = dct_blocks[:, :, 3, 4].flatten()
    raw_votes = np.where(c1 > c2, 1, -1)

    num_blocks = len(raw_votes)
    pad_len = ((num_blocks + bit_length - 1) // bit_length) * bit_length
    padded = np.pad(raw_votes, (0, pad_len - num_blocks), constant_values=0)
    reshaped = padded.reshape(-1, bit_length)

    bit_sums = reshaped.sum(axis=0)
    return np.where(bit_sums >= 0, 1, 0).astype(np.int32)


def verify_video_watermark(video_path: str, candidate_cert_ids: list[str]) -> dict:
    """
    Scans sampled frames of a suspect clip, aggregates extracted DCT bits across
    frames, and compares against candidate certificate IDs.
    """
    cap = cv2.VideoCapture(video_path)
    if not cap.isOpened():
        raise ValueError("Could not open suspect video stream.")

    frame_idx = 0
    sampled_bits = []

    while True:
        ret, frame = cap.read()
        if not ret:
            break

        # Sample every 5th frame (up to 40 frames max for fast verification)
        if frame_idx % 5 == 0 and len(sampled_bits) < 40:
            ycrcb = cv2.cvtColor(frame, cv2.COLOR_BGR2YCrCb)
            y, _, _ = cv2.split(ycrcb)
            bits = extract_dct_bits_from_frame(y, bit_length=64)
            sampled_bits.append(bits)

        frame_idx += 1

    cap.release()

    if not sampled_bits:
        return {"matched": False, "confidence": 0.0, "cert_id": None}

    # Majority vote across all sampled frames
    stacked = np.array(sampled_bits)
    consensus_bits = (np.mean(stacked, axis=0) >= 0.5).astype(np.int32)

    best_cert = None
    best_confidence = 0.0

    for cid in candidate_cert_ids:
        target_bits = cert_id_to_bits(cid, length=64)
        matches = np.sum(consensus_bits == target_bits)
        confidence = round((matches / 64.0) * 100.0, 1)
        if confidence > best_confidence:
            best_confidence = confidence
            best_cert = cid

    # Threshold: >= 78% bit agreement confirms watermark survival after compression
    is_matched = best_confidence >= 78.0
    return {
        "matched": is_matched,
        "cert_id": best_cert if is_matched else None,
        "confidence": best_confidence,
        "frames_scanned": len(sampled_bits),
    }
