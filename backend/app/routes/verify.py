from app.limits import rate_limit
import asyncio
import shutil
import uuid
from pathlib import Path
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.database import get_db
from app.models import Certificate
from app.services.verify_engine import verify_video_watermark

router = APIRouter(prefix="/api", tags=["Verify"])
VERIFY_TMP = Path("temp_verify")
VERIFY_TMP.mkdir(exist_ok=True)

@router.get("/certificate/{cert_id}")
async def get_certificate(cert_id: str, db: AsyncSession = Depends(get_db)):
    res = await db.execute(select(Certificate).where(Certificate.id == cert_id))
    cert = res.scalar_one_or_none()
    if not cert:
        raise HTTPException(status_code=404, detail="Certificate not found.")
    return {
        "cert_id": cert.id,
        "creator_handle": cert.creator_handle,
        "sha256_hash": cert.sha256_hash,
        "duration_seconds": cert.duration_seconds,
        "shield_strength": cert.shield_strength,
        "created_at": cert.created_at.isoformat(),
    }


@router.post("/verify", dependencies=[Depends(rate_limit)])
async def verify_suspect_clip(
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
):
    temp_path = VERIFY_TMP / f"{uuid.uuid4().hex}.mp4"

    try:
        # Stream upload to disk and enforce 50MB cap.
        size = 0

        with temp_path.open("wb") as buffer:
            while chunk := await file.read(1024 * 1024):
                size += len(chunk)

                if size > 50 * 1024 * 1024:
                    raise HTTPException(
                        status_code=413,
                        detail="File exceeds 50MB limit.",
                    )

                buffer.write(chunk)

        # Find certificates available for comparison.
        res = await db.execute(select(Certificate.id))
        candidate_ids = [row[0] for row in res.all()]

        if not candidate_ids:
            return {
                "matched": False,
                "confidence": 0.0,
                "frames_scanned": 0,
                "certificate": None,
            }

        # Run the video verification process.
        scan_result = await asyncio.to_thread(
            verify_video_watermark,
            str(temp_path),
            candidate_ids,
        )

        matched_cert = None

        if scan_result["matched"] and scan_result["cert_id"]:
            cert_res = await db.execute(
                select(Certificate).where(
                    Certificate.id == scan_result["cert_id"]
                )
            )

            cert_obj = cert_res.scalar_one_or_none()

            if cert_obj:
                matched_cert = {
                    "cert_id": cert_obj.id,
                    "creator_handle": cert_obj.creator_handle,
                    "sha256_hash": cert_obj.sha256_hash,
                    "created_at": cert_obj.created_at.isoformat(),
                }

        return {
            "matched": bool(scan_result["matched"]),
            "confidence": float(scan_result["confidence"]),
            "frames_scanned": int(
                scan_result.get("frames_scanned", 0)
            ),
            "certificate": matched_cert,
        }

    finally:
        temp_path.unlink(missing_ok=True)
        await file.close()
