import time
from collections import defaultdict
from fastapi import HTTPException, Request

_hits = defaultdict(list)

def rate_limit(request: Request):
    """Allows 5 uploads per minute per IP address."""
    ip = request.client.host if request.client else "unknown"
    now = time.time()
    _hits[ip] = [t for t in _hits[ip] if now - t < 60]
    if len(_hits[ip]) >= 5:
        raise HTTPException(status_code=429, detail="Too many uploads. Wait a minute.")
    _hits[ip].append(now)