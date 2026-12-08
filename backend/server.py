import os
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse

SNAPSHOT = Path(__file__).resolve().parents[1] / "data" / "vehicles.json"
ORIGINS = [
    origin.strip().rstrip("/")
    for origin in os.environ.get("ALLOWED_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000").split(",")
    if origin.strip()
]

app = FastAPI(title="Motor Index API")
app.add_middleware(CORSMiddleware, allow_origins=ORIGINS, allow_methods=["GET"])


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/api/vehicles", response_class=FileResponse)
def vehicles():
    return FileResponse(SNAPSHOT, media_type="application/json", headers={"Cache-Control": "public, max-age=300"})
