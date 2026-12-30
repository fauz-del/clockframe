# CloakFrame

CloakFrame helps video creators mark their clips before posting them. It hides an ownership signature inside the picture, records a certificate, and lets you check later whether a copy carries that signature.

## Why it exists

Short videos get downloaded and reposted without credit. CloakFrame gives a creator a record of their protected export and a way to test a suspicious copy against it.

## What it does

1. You upload a clip and choose a strength: light, balanced or heavy.
2. The server resizes it to a maximum width of 720 pixels at 30 frames per second.
3. It adds small alternating changes along the edges in each frame.
4. It writes a watermark into the brightness channel of every 5th frame, using a 2D discrete cosine transform (DCT) on 8x8 blocks.
5. It removes the original file metadata, adds the creator handle and certificate ID, and keeps the audio.
6. It saves a certificate with a SHA-256 fingerprint of the final file.

To verify a copy, the server reads up to 40 sampled frames, rebuilds the 64 bit signature and compares it with every saved certificate. An agreement of 78% or higher is reported as a match.

## What it does not do

- It cannot stop anyone from downloading, copying or training on a video.
- A match is supporting evidence, not legal proof of ownership.
- Creator handles are not yet tied to accounts, so anyone can type any handle.
- Trimming or cropping can break detection.
- The effect of the edge changes on AI motion analysis has not been tested.

## Limits

| Item | Limit |
| --- | --- |
| Formats | MP4, MOV, WEBM |
| Length | 15 seconds |
| File size | 50 MB |
| Temporary job files | Cleared after about 10 minutes |

## Built with

- Frontend: Next.js, React, TypeScript, Tailwind CSS, GSAP, Lucide icons
- Backend: Python, FastAPI, OpenCV, NumPy, SciPy, FFmpeg, SQLAlchemy
- Database: SQLite for local work, with PostgreSQL supported through `DATABASE_URL`

## Run it locally

You need Node.js 20.9 or newer and Python 3.12 or newer. The backend code is on the `backend` branch until it is merged into `main`.

### Backend

```powershell
cd backend
python -m venv venv
.\venv\Scripts\python.exe -m pip install -r requirements.txt
.\venv\Scripts\python.exe -m uvicorn app.main:app --reload
```

The API runs at `http://127.0.0.1:8000`, with interactive docs at `/docs`.

### Frontend

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000`.

## Settings

| Variable | Used by | Default |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | Frontend | `http://127.0.0.1:8000` |
| `DATABASE_URL` | Backend | Local SQLite file |
| `FRONTEND_ORIGINS` | Backend | `http://localhost:3000,http://127.0.0.1:3000` |

## API

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/health` | Check that the server is running |
| POST | `/api/shield` | Upload a clip for marking |
| GET | `/api/status/{job_id}` | Follow progress |
| GET | `/api/download/{job_id}` | Download the marked video |
| GET | `/api/diagnostic/{job_id}` | View the edge map image |
| POST | `/api/verify` | Check a clip for a saved mark |
| GET | `/api/certificate/{cert_id}` | Read a certificate |

## Testing

From the `backend` folder:

```powershell
.\venv\Scripts\python.exe attack_test.py path\to\video.mp4
```

This checks detection on unmarked, untouched, compressed, resized and cropped copies.

## Roadmap

- Keep detection working after trimming and cropping
- Test against real TikTok, Instagram and WhatsApp uploads
- Add creator accounts
- Finish the public certificate page
- Queue processing jobs and add lasting file storage

## Author

Built by Fauzie, a frontend developer in Lagos, Nigeria.