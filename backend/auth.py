import hashlib
import hmac
import time
import os
import secrets
from typing import Optional, Dict

# Secret key for JWT signing. Must be set in environment - no default for security.
SECRET_KEY = os.getenv("SOVEREIGN_JWT_SECRET")
if not SECRET_KEY:
    raise RuntimeError("SOVEREIGN_JWT_SECRET environment variable must be set")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_SECONDS = 60 * 60 * 24 * 7  # 7 days

# Secure cookie settings for JWT (when migrating from localStorage)
SECURE_COOKIE_SETTINGS = {
    "httponly": True,
    "secure": True,           # Requires HTTPS
    "samesite": "lax",        # CSRF protection
    "max_age": ACCESS_TOKEN_EXPIRE_SECONDS,
    "path": "/",
}

def hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 120_000)
    return f"pbkdf2_sha256${salt}${digest.hex()}"

def needs_password_rehash(hashed_password: str) -> bool:
    return not hashed_password.startswith("pbkdf2_sha256$")

def verify_password(plain_password: str, hashed_password: str) -> bool:
    if hashed_password.startswith("pbkdf2_sha256$"):
        _, salt, expected = hashed_password.split("$", 2)
        digest = hashlib.pbkdf2_hmac("sha256", plain_password.encode("utf-8"), salt.encode("utf-8"), 120_000)
        return hmac.compare_digest(digest.hex(), expected)

    # Accept legacy demo hashes once, allowing existing databases to remain usable.
    legacy_salt = "apex_charter_salt_v1"
    legacy = hashlib.sha256((legacy_salt + plain_password).encode("utf-8")).hexdigest()
    return hmac.compare_digest(legacy, hashed_password)

# Lightweight standard JWT implementation to avoid any system library variance
import json
import base64

def base64url_encode(input_bytes: bytes) -> str:
    return base64.urlsafe_b64encode(input_bytes).decode('utf-8').replace('=', '')

def base64url_decode(input_str: str) -> bytes:
    rem = len(input_str) % 4
    if rem > 0:
        input_str += '=' * (4 - rem)
    return base64.urlsafe_b64decode(input_str.encode('utf-8'))

def create_access_token(data: dict) -> str:
    header = {"alg": "HS256", "typ": "JWT"}
    payload = data.copy()
    payload["exp"] = int(time.time()) + ACCESS_TOKEN_EXPIRE_SECONDS

    header_json = json.dumps(header, separators=(',', ':')).encode('utf-8')
    payload_json = json.dumps(payload, separators=(',', ':')).encode('utf-8')

    segments = [base64url_encode(header_json), base64url_encode(payload_json)]
    signing_input = ".".join(segments).encode('utf-8')
    signature = hmac.new(SECRET_KEY.encode('utf-8'), signing_input, hashlib.sha256).digest()
    segments.append(base64url_encode(signature))
    return ".".join(segments)

def decode_access_token(token: str) -> Optional[Dict]:
    try:
        parts = token.split('.')
        if len(parts) != 3:
            return None
        signing_input = f"{parts[0]}.{parts[1]}".encode('utf-8')
        expected_sig = hmac.new(SECRET_KEY.encode('utf-8'), signing_input, hashlib.sha256).digest()
        actual_sig = base64url_decode(parts[2])
        if not hmac.compare_digest(expected_sig, actual_sig):
            return None
        payload = json.loads(base64url_decode(parts[1]).decode('utf-8'))
        if payload.get("exp", 0) < time.time():
            return None
        return payload
    except Exception:
        return None
