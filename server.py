"""Minimal ASGI server for the built RAG QA Review app.

It serves the Vite production build (a single self-contained ``dist/index.html``)
as static files. Build once, then run with uvicorn:

    npm run build
    uvicorn server:app --host 0.0.0.0 --port 8000

Or just ``python server.py`` (honours the HOST / PORT environment variables).
"""
import os
from pathlib import Path

from starlette.applications import Starlette
from starlette.staticfiles import StaticFiles

DIST = Path(__file__).resolve().parent / "dist"

if not DIST.exists():
    raise RuntimeError(f"找不到建置輸出 {DIST} — 請先執行 `npm run build`（dist not found; run `npm run build` first）.")

# html=True serves index.html at "/" (and for directory requests).
app = Starlette()
app.mount("/", StaticFiles(directory=DIST, html=True), name="static")

if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host=os.environ.get("HOST", "0.0.0.0"), port=int(os.environ.get("PORT", "8000")))
