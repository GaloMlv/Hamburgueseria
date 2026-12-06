"""
Default root ASGI entrypoint for deployment platforms (Vercel, Render, Railway, Uvicorn).
Exposes the Starlette `app` instance from `backend.server`.
"""

from backend.server import app

__all__ = ["app"]
