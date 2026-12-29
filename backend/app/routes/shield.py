import asyncio
import hashlib
import os
import shutil
import uuid
from pathlib import Path
from fastapi import APIRouter, BackgroundTasks, Depends, File, Form, HTTPException, UploadFile
from fastapi.responses import FileResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.database import AsyncSessionLocal, get_db
from app.models import Certificate, ProcessingJob
from app.services.ffmpeg_handler import (
    finalize_mux_and_metadata,
    normalize_for_processing,
    probe_video_metadata,
)
from app.services.shield_engine import process_video_frames
from app.services.verify_engine import compute_video_phash
from app.limits import rate_limit

router = APIRouter(prefix="/api", tags=["Shield"])
TEMP_ROOT = Path("temp_jobs")
TEMP_ROOT.mkdir(exist_ok=True)

async def run_shield_pipeline(
    job_id: str,
    cert_id: str,
    job_dir: Path,
    raw_path: Path,
    creator_handle: str,
    strength: str,
    has_audio: bool,
    duration: float,
):
    norm_path = job_dir / "norm.mp4"
    silent_path = job_dir / "silent.mp4"
    diag_path = job_dir / "diagnostic.jpg"
    final_path = job_dir / "shielded.mp4"

    async def update_job(status: str, progress: int, log: str, error: str | None = None):
        async with AsyncSessionLocal() as db:
            res = await db.execute(select(ProcessingJob).where(ProcessingJob.job_id == job_id))
            job = res.scalar_one_or_none()
            if job:
                job.status = status
                job.progress = progress
                job.log_message = log
                job.error_detail = error
                await db.commit()

    try:
        await update_job("processing", 15, "[01/03] Normalizing video resolution & frame rate...")
        await asyncio.to_thread(normalize_for_processing, str(raw_path), str(norm_path))

        await update_job("processing", 35, "[02/03] Injecting edge perturbations & DCT watermark...")
        await asyncio.to_thread(
            process_video_frames,
            str(norm_path),
            str(silent_path),
            str(diag_path),
            cert_id,
            strength,
        )

        await update_job("processing", 85, "[03/03] Signing SHA-256 manifest & muxing audio...")
        await asyncio.to_thread(
            finalize_mux_and_metadata,
            str(silent_path),
            str(raw_path),
            str(final_path),
            cert_id,
            creator_handle,
            has_audio,
        )

        # Compute cryptographic SHA-256 of final file + backup pHash
        sha256 = hashlib.sha256(final_path.read_bytes()).hexdigest()
        phash = await asyncio.to_thread(compute_video_phash, str(final_path))

        # Persist Certificate in DB
        async with AsyncSessionLocal() as db:
            cert = Certificate(
                id=cert_id,
                creator_handle=creator_handle,
                sha256_hash=sha256,
                original_phash=phash,
                duration_seconds=duration,
                shield_strength=strength,
            )
            db.add(cert)
            await db.commit()

        await update_job("complete", 100, "[DONE] 3-Layer Signal Shield verified & certificate minted.")

    except Exception as exc:
        await update_job("failed", 0, "Processing failed.", str(exc))
    finally:

        for f in [raw_path, norm_path, silent_path]:
            if f.exists():
                f.unlink(missing_ok=True)


@router.post("/shield", dependencies=[Depends(rate_limit)])
async def create_shield_job(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    creator_handle: str = Form("@anonymous_creator"),
    strength: str = Form("balanced"),
    db: AsyncSession = Depends(get_db),
):
    if strength not in {"light", "balanced", "heavy"}:
        strength = "balanced"

    clean_handle = creator_handle.strip() or "@anonymous_creator"

    if not clean_handle.startswith("@"):
        clean_handle = f"@{clean_handle}"

    job_id = f"job_{uuid.uuid4().hex[:8]}"
    cert_id = f"cf_{uuid.uuid4().hex[:8]}"

    job_dir = TEMP_ROOT / job_id
    job_dir.mkdir(parents=True, exist_ok=True)

    # Keep a safe, controlled file extension.
    suffix = Path(file.filename or "").suffix.lower()

    if suffix not in {".mp4", ".mov", ".webm"}:
        suffix = ".mp4"

    raw_path = job_dir / f"raw{suffix}"

    # Stream upload to disk and enforce 50MB cap.
    size_bytes = 0

    try:
        with raw_path.open("wb") as buffer:
            while chunk := await file.read(1024 * 1024):
                size_bytes += len(chunk)

                if size_bytes > 50 * 1024 * 1024:
                    raise HTTPException(
                        status_code=413,
                        detail="File exceeds 50MB limit.",
                    )

                buffer.write(chunk)

        # Probe duration before heavy CPU work.
        try:
            meta = await asyncio.to_thread(
                probe_video_metadata,
                str(raw_path),
            )
        except Exception as exc:
            raise HTTPException(
                status_code=400,
                detail=str(exc),
            ) from exc

        if meta["duration"] > 15.5:
            raise HTTPException(
                status_code=400,
                detail=(
                    f"Clip is {meta['duration']}s. "
                    "Free tier supports up to 15.0 seconds."
                ),
            )

        job = ProcessingJob(
            job_id=job_id,
            cert_id=cert_id,
            status="queued",
            progress=5,
            log_message=(
                "[00/03] Clip validated. "
                "Queued for Signal Shield..."
            ),
        )

        db.add(job)
        await db.commit()

        background_tasks.add_task(
            run_shield_pipeline,
            job_id,
            cert_id,
            job_dir,
            raw_path,
            clean_handle,
            strength,
            meta["has_audio"],
            meta["duration"],
        )

        return {
            "job_id": job_id,
            "cert_id": cert_id,
        }

    except Exception:
        # Remove incomplete uploads if validation or processing setup fails.
        shutil.rmtree(job_dir, ignore_errors=True)
        raise
    finally:
        await file.close()


@router.get("/status/{job_id}")
async def get_job_status(job_id: str, db: AsyncSession = Depends(get_db)):
    res = await db.execute(select(ProcessingJob).where(ProcessingJob.job_id == job_id))
    job = res.scalar_one_or_none()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found.")

    payload = {
        "job_id": job.job_id,
        "cert_id": job.cert_id,
        "status": job.status,
        "progress": job.progress,
        "log_message": job.log_message,
        "error_detail": job.error_detail,
    }

    if job.status == "complete" and job.cert_id:
        cert_res = await db.execute(select(Certificate).where(Certificate.id == job.cert_id))
        cert = cert_res.scalar_one_or_none()
        if cert:
            payload.update(
                {
                    "creator_handle": cert.creator_handle,
                    "sha256_hash": cert.sha256_hash,
                    "strength": cert.shield_strength,
                    "timestamp": cert.created_at.isoformat(),
                    "download_url": f"/api/download/{job.job_id}",
                    "diagnostic_url": f"/api/diagnostic/{job.job_id}",
                }
            )
    return payload

@router.get("/download/{job_id}")
async def download_shielded_video(job_id: str):
    file_path = TEMP_ROOT / job_id / "shielded.mp4"
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="File expired or not ready.")
    return FileResponse(
        path=file_path,
        media_type="video/mp4",
        filename=f"cloakframe_{job_id}.mp4",
    )

@router.get("/diagnostic/{job_id}")
async def get_diagnostic_frame(job_id: str):
    diag_path = TEMP_ROOT / job_id / "diagnostic.jpg"
    if not diag_path.exists():
        raise HTTPException(status_code=404, detail="Diagnostic image expired.")
    return FileResponse(path=diag_path, media_type="image/jpeg")
