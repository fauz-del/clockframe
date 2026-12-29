import asyncio
import shutil
import time
import os
from contextlib import asynccontextmanager
from pathlib import Path
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import Base, engine
from app.routes import shield, verify

TEMP_ROOT = Path("temp_jobs")
MAX_AGE_SECONDS = 600  # 10 minutes

async def cleanup_expired_jobs():
    while True:
        await asyncio.sleep(60)
        if TEMP_ROOT.exists():
            now = time.time()
            for folder in TEMP_ROOT.iterdir():
                if folder.is_dir():
                    age = now - folder.stat().st_mtime
                    if age > MAX_AGE_SECONDS:
                        shutil.rmtree(folder, ignore_errors=True)

@asynccontextmanager
async def lifespan(app: FastAPI):
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    cleanup_task = asyncio.create_task(cleanup_expired_jobs())
    yield
    cleanup_task.cancel()

app = FastAPI(title="CloakFrame Signal API", version="1.0.0", lifespan=lifespan)

ORIGINS = os.getenv("FRONTEND_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000").split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=ORIGINS,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

app.include_router(shield.router)
app.include_router(verify.router)

@app.get("/health")
async def health_check():
    return {"status": "online", "engine": "OpenCV + DCT-2D"}
