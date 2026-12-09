import json
import logging
import os
from pathlib import Path
from threading import Lock
from time import monotonic
from urllib.request import urlopen

from fastapi import FastAPI, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import FileResponse

DATA_DIR = Path(__file__).resolve().parents[1] / "data"
SNAPSHOT = DATA_DIR / "vehicles.json"
PUBLIC_SOURCE = json.loads((DATA_DIR / "public-source.json").read_text())["snapshotUrl"]
FOLLOW_MAIN = os.environ.get("FOLLOW_MAIN_SNAPSHOT", "").lower() == "true"
BASE_YEAR = json.loads(SNAPSHOT.read_text())["annualSegments"]["years"][-1]
CACHE_HEADERS = {"Cache-Control": "public, max-age=60"}
MAX_BYTES = 8 * 1024 * 1024
logger = logging.getLogger(__name__)
refresh_lock = Lock()
next_refresh = 0.0
cached_snapshot = None
ORIGINS = [
    origin.strip().rstrip("/")
    for origin in os.environ.get("ALLOWED_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000").split(",")
    if origin.strip()
]

app = FastAPI(title="Motor Index API")
app.add_middleware(GZipMiddleware, minimum_size=1024)
app.add_middleware(CORSMiddleware, allow_origins=ORIGINS, allow_methods=["GET"])


def public_snapshot():
    global next_refresh, cached_snapshot
    with refresh_lock:
        now = monotonic()
        if now < next_refresh:
            return cached_snapshot
        next_refresh = now + 60
        last_good = cached_snapshot

    try:
        with urlopen(PUBLIC_SOURCE, timeout=2) as response:
            content = response.read(MAX_BYTES + 1)
        if len(content) > MAX_BYTES:
            raise ValueError("Public snapshot exceeds the response limit")
        data = json.loads(content)
        annual = data["annual"]
        categories = data["annualSegments"]
        last_year = categories["years"][-1]
        if (
            annual["coverage"] != "active-and-archived"
            or categories["coverage"] != "active-and-archived"
            or not categories["byGroup"]
            or not data["registrations"]["dimensions"]["company"]
            or not data["production"]["dimensions"]["group"]
            or last_year != annual["years"][-1]
            or last_year < (last_good[0] if last_good else BASE_YEAR)
        ):
            raise ValueError("Public snapshot is older or incomplete")
    except (OSError, ValueError, KeyError, TypeError, IndexError) as error:
        logger.warning("Could not refresh public VAHAN data: %s", error)
        return last_good

    with refresh_lock:
        cached_snapshot = (last_year, content)
        next_refresh = monotonic() + 300
        return cached_snapshot


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/api/vehicles", response_class=Response)
def vehicles():
    current = public_snapshot() if FOLLOW_MAIN else None
    if current:
        return Response(current[1], media_type="application/json", headers=CACHE_HEADERS)
    return FileResponse(SNAPSHOT, media_type="application/json", headers=CACHE_HEADERS)
