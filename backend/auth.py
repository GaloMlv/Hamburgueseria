"""
Authentication & Session Security for Roti Bombal Admin Panel.
Uses PBKDF2-HMAC-SHA256 password verification and HMAC-signed
HTTP-only session cookies via itsdangerous.
"""

from __future__ import annotations

import hashlib
import hmac
import os
import secrets
from pathlib import Path
from typing import Optional

from itsdangerous import BadSignature, SignatureExpired, URLSafeTimedSerializer
from starlette.requests import Request

DATA_DIR = Path("/tmp/roti_data") if os.environ.get("VERCEL") else (Path(__file__).resolve().parent.parent / "data")
SECRET_KEY_FILE = DATA_DIR / ".secret_key"
SESSION_COOKIE_NAME = "roti_admin_session"
SESSION_MAX_AGE_SECONDS = 60 * 60 * 12  # 12 hours


def _load_secret_key() -> str:
    env_key = os.environ.get("ROTI_SECRET_KEY")
    if env_key:
        return env_key
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    if SECRET_KEY_FILE.exists():
        return SECRET_KEY_FILE.read_text(encoding="utf-8").strip()
    generated = secrets.token_urlsafe(48)
    SECRET_KEY_FILE.write_text(generated, encoding="utf-8")
    return generated


def get_serializer() -> URLSafeTimedSerializer:
    return URLSafeTimedSerializer(_load_secret_key(), salt="roti-bombal-admin-v1")


def get_configured_admin_password() -> str:
    # Default documented demo/dev password; override via ROTI_ADMIN_PASSWORD in production.
    return os.environ.get("ROTI_ADMIN_PASSWORD", "RotiBombal2026!")


def verify_admin_password(candidate: str) -> bool:
    expected = get_configured_admin_password()
    # Constant-time comparison over derived digests
    salt = b"roti-bombal-admin-salt"
    cand_hash = hashlib.pbkdf2_hmac("sha256", candidate.encode("utf-8"), salt, 120_000)
    exp_hash = hashlib.pbkdf2_hmac("sha256", expected.encode("utf-8"), salt, 120_000)
    return hmac.compare_digest(cand_hash, exp_hash)


def create_session_token(username: str = "admin") -> str:
    return get_serializer().dumps({"sub": username, "role": "admin"})


def verify_session_token(token: Optional[str]) -> Optional[dict]:
    if not token:
        return None
    try:
        data = get_serializer().loads(token, max_age=SESSION_MAX_AGE_SECONDS)
        if isinstance(data, dict) and data.get("role") == "admin":
            return data
    except (BadSignature, SignatureExpired):
        return None
    return None


def get_current_admin(request: Request) -> Optional[dict]:
    token = request.cookies.get(SESSION_COOKIE_NAME)
    return verify_session_token(token)
