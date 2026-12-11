import hashlib
import hmac
import json
import logging
import os
import secrets
import sqlite3
import time
import uuid
from pathlib import Path
from typing import Optional, List
from fastapi import FastAPI, HTTPException, Depends, Query, Response, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from psycopg import IntegrityError as PostgresIntegrityError
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import JSONResponse
from pydantic import BaseModel, Field

from database import get_db, init_db
from pricing import (
    haversine_distance_nm,
    estimate_flight_time_hours,
    calculate_quote_pricing,
    find_fuel_stops,
    is_route_feasible,
    estimate_co2_metrics
)
from auth import (
    hash_password,
    verify_password,
    needs_password_rehash,
    create_access_token,
    decode_access_token
)
from pdf_generator import generate_charter_quote_pdf
from email_service import send_otp_email

app = FastAPI(
    title="Sovereign Aero - Private Jet Charter Brokerage API",
    description="Digital private jet charter brokerage platform with instant Haversine distance, flight-time pricing, and empty-leg marketplace.",
    version="1.0.0"
)


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=(self)"
        response.headers["Cross-Origin-Opener-Policy"] = "same-origin"
        response.headers["Cross-Origin-Resource-Policy"] = "same-site"
        # Content-Security-Policy: restrict sources to prevent XSS
        response.headers["Content-Security-Policy"] = (
            "default-src 'self'; "
            "script-src 'self'; "
            "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://unpkg.com; "
            "img-src 'self' data: https:; "
            "font-src 'self' data: https://fonts.gstatic.com; "
            "connect-src 'self' https:; "
            "frame-ancestors 'none';"
        )
        if request.url.scheme == "https":
            response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
        return response


app.add_middleware(SecurityHeadersMiddleware)


# Request ID middleware for tracing
class RequestIDMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        request_id = request.headers.get("x-request-id", str(uuid.uuid4())[:8])
        request.state.request_id = request_id
        response = await call_next(request)
        response.headers["X-Request-ID"] = request_id
        return response


# Request size limit middleware (1 MB)
class RequestSizeLimitMiddleware(BaseHTTPMiddleware):
    MAX_SIZE = 1_048_576  # 1 MB

    async def dispatch(self, request: Request, call_next):
        content_length = request.headers.get("content-length")
        if content_length and int(content_length) > self.MAX_SIZE:
            return JSONResponse(
                status_code=413,
                content={"detail": "Request too large (max 1 MB)"},
            )
        return await call_next(request)


app.add_middleware(RequestIDMiddleware)
app.add_middleware(RequestSizeLimitMiddleware)


# Structured JSON logging with PII redaction
class JSONFormatter(logging.Formatter):
    def format(self, record: logging.LogRecord) -> str:
        log = {
            "timestamp": self.formatTime(record),
            "level": record.levelname,
            "request_id": getattr(record, "request_id", None),
            "message": record.getMessage(),
        }
        # Redact common PII fields from message
        msg_lower = log["message"].lower()
        for key in ("email", "password", "token", "authorization", "otp", "secret"):
            if key in msg_lower:
                log["message"] = "[REDACTED]"
                break
        return json.dumps(log)


handler = logging.StreamHandler()
handler.setFormatter(JSONFormatter())
logging.basicConfig(handlers=[handler], level=logging.INFO)
logger = logging.getLogger(__name__)


login_attempts = {}
otp_request_attempts = {}
# Account lockout tracking (per email, 15 min window, 5 failures)
failed_login_attempts = {}


def set_auth_cookie(response: Optional[Response], token: str) -> None:
    if response is None:
        return
    secure_cookie = os.getenv("SOVEREIGN_COOKIE_SECURE", "false").lower() == "true"
    response.set_cookie(
        key="access_token",
        value=token,
        httponly=True,
        secure=secure_cookie,
        samesite="lax",
        max_age=60 * 60 * 24 * 7,
        path="/",
    )


def client_ip(request: Optional[Request]) -> str:
    if request is None:
        return "local-test"
    client_host = request.client.host if request.client else "unknown"
    trusted_proxy = os.getenv("TRUSTED_PROXY_IP")
    if trusted_proxy and client_host == trusted_proxy:
        forwarded = request.headers.get("x-forwarded-for")
        if forwarded:
            return forwarded.split(",")[0].strip()
    return client_host


def is_rate_limited(bucket: dict, key: str, limit: int, window_seconds: int) -> bool:
    now = time.time()
    if len(bucket) > 1000:
        stale_keys = [k for k, ts in bucket.items() if not any(t > now - window_seconds for t in ts)]
        for k in stale_keys:
            bucket.pop(k, None)
    timestamps = [timestamp for timestamp in bucket.get(key, []) if timestamp > now - window_seconds]
    if len(timestamps) >= limit:
        bucket[key] = timestamps
        return True
    timestamps.append(now)
    bucket[key] = timestamps
    return False


# Password validation with detailed feedback
def validate_password(password: str) -> list[str]:
    errors = []
    if len(password) < 12:
        errors.append("at least 12 characters")
    if not any(c.isupper() for c in password):
        errors.append("one uppercase letter")
    if not any(c.islower() for c in password):
        errors.append("one lowercase letter")
    if not any(c.isdigit() for c in password):
        errors.append("one number")
    if not any(c in "!@#$%^&*()_+-=[]{}|;:,.<>?" for c in password):
        errors.append("one special character")
    return errors


# Account lockout helpers (per email, 15 min window, 5 failures)
LOCKOUT_WINDOW = 15 * 60
MAX_FAILED_ATTEMPTS = 5


def is_account_locked(email: str) -> bool:
    email = email.lower()
    now = time.time()
    attempts = failed_login_attempts.get(email, [])
    recent = [t for t in attempts if t > now - LOCKOUT_WINDOW]
    return len(recent) >= MAX_FAILED_ATTEMPTS


def record_failed_login(email: str):
    email = email.lower()
    now = time.time()
    attempts = failed_login_attempts.get(email, [])
    recent = [t for t in attempts if t > now - LOCKOUT_WINDOW]
    recent.append(now)
    failed_login_attempts[email] = recent


def clear_failed_logins(email: str):
    failed_login_attempts.pop(email.lower(), None)

@app.on_event("startup")
def startup_initialize_database():
    init_db()
    from seed_data import seed_database_if_empty

    seed_database_if_empty()

# Enable CORS for local Vite frontend and general access
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        origin.strip()
        for origin in os.getenv(
            "SOVEREIGN_CORS_ORIGINS",
            "http://127.0.0.1:5173,http://localhost:5173"
        ).split(",")
        if origin.strip()
    ],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization", "Accept"],
)

security = HTTPBearer(auto_error=False)

def get_current_user(
    request: Request,
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security),
):
    token = credentials.credentials if credentials else request.cookies.get("access_token")
    if not token:
        return None
    payload = decode_access_token(token)
    if not payload:
        raise HTTPException(status_code=401, detail="Invalid or expired authentication token")
    
    conn = get_db()
    user = conn.execute("SELECT * FROM users WHERE user_id = ?", (payload.get("user_id"),)).fetchone()
    conn.close()
    if not user:
        raise HTTPException(status_code=401, detail="User account not found")
    user_data = dict(user)
    if user_data["status"] == "pending":
        raise HTTPException(status_code=403, detail="Your account is pending broker verification.")
    if user_data["status"] == "suspended":
        raise HTTPException(status_code=403, detail="Your account has been suspended.")
    return user_data

def require_roles(user: Optional[dict], *roles: str):
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required")
    if user["role"] not in roles:
        raise HTTPException(status_code=403, detail="You do not have permission to perform this action")

# ----------------- PYDANTIC SCHEMAS -----------------

class LoginRequest(BaseModel):
    email: str
    password: str

class SendOtpRequest(BaseModel):
    email: str
    full_name: Optional[str] = None

class RegisterRequest(BaseModel):
    full_name: str
    email: str
    password: str
    otp_code: str
    role: str = "client"
    company_name: Optional[str] = None
    phone: Optional[str] = None

class PasswordResetRequest(BaseModel):
    email: str

class PasswordResetConfirm(BaseModel):
    email: str
    otp_code: str
    new_password: str

class QuoteCalculationRequest(BaseModel):
    origin_airport_id: int
    destination_airport_id: int
    aircraft_id: Optional[int] = None
    passenger_count: int = Field(default=4, gt=0, le=500)
    commission_rate: float = Field(default=0.08, gt=0, le=1)
    round_trip: bool = False

class CharterRequestCreate(BaseModel):
    origin_airport_id: int
    destination_airport_id: int
    departure_at: str
    return_at: Optional[str] = None
    passenger_count: int = Field(default=4, gt=0, le=500)
    preferred_category: Optional[str] = None
    notes: Optional[str] = None

class QuoteCreate(BaseModel):
    request_id: int
    aircraft_id: int
    commission_rate: float = Field(default=0.08, gt=0, le=1)
    status: str = "approved"
    round_trip: bool = False

class EmptyLegCreate(BaseModel):
    aircraft_id: int
    origin_airport_id: int
    destination_airport_id: int
    departure_window: str
    available_seats: int = Field(gt=0, le=500)
    regular_price: float = Field(gt=0)
    discount_price: float = Field(gt=0)
    notes: Optional[str] = None

def validate_image_url(url: Optional[str]) -> Optional[str]:
    if url is None:
        return None
    cleaned = url.strip()
    if not cleaned:
        return None
    if cleaned.startswith("/aircraft/") or cleaned.startswith("https://"):
        return cleaned
    raise HTTPException(status_code=400, detail="image_url must use https:// or a local /aircraft/ path")


class AircraftCreate(BaseModel):
    tail_number: str
    model: str
    category: str
    seats: int = Field(gt=0, le=500)
    range_nm: int = Field(gt=0, le=20000)
    speed_knots: int = Field(gt=0, le=2000)
    hourly_rate: float = Field(gt=0, le=250000)
    home_base_airport_id: Optional[int] = None
    baggage_capacity_cuft: int = Field(default=80, ge=0, le=5000)
    amenities: Optional[str] = "High-speed Wi-Fi, Lavatory, Executive Club Seating"
    image_url: Optional[str] = None

class AircraftUpdate(BaseModel):
    hourly_rate: Optional[float] = Field(default=None, gt=0, le=250000)
    availability_status: Optional[str] = None
    seats: Optional[int] = Field(default=None, gt=0, le=500)
    amenities: Optional[str] = None

# ----------------- AUTH ENDPOINTS -----------------

@app.post("/api/auth/login")
def login(req: LoginRequest, request: Request = None, response: Response = None):
    ip = client_ip(request)
    if is_rate_limited(login_attempts, ip, 10, 15 * 60):
        raise HTTPException(status_code=429, detail="Too many login attempts. Please try again later.")

    email = req.email.lower().strip()
    # Account lockout check (per email)
    if is_account_locked(email):
        raise HTTPException(status_code=429, detail="Account temporarily locked. Try again in 15 minutes.")

    conn = get_db()
    user = conn.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()
    conn.close()

    if not user or not verify_password(req.password, user["password_hash"]):
        record_failed_login(email)
        raise HTTPException(status_code=401, detail="Invalid email or password")
    if user["status"] == "pending":
        raise HTTPException(status_code=403, detail="Your account is pending broker verification.")
    if user["status"] == "suspended":
        raise HTTPException(status_code=403, detail="Your account has been suspended.")

    if needs_password_rehash(user["password_hash"]):
        conn = get_db()
        conn.execute("UPDATE users SET password_hash = ? WHERE user_id = ?", (hash_password(req.password), user["user_id"]))
        conn.commit()
        conn.close()

    clear_failed_logins(email)

    token = create_access_token({
        "user_id": user["user_id"],
        "email": user["email"],
        "role": user["role"],
        "full_name": user["full_name"]
    })
    set_auth_cookie(response, token)

    return {
        "token_type": "bearer",
        "user": {
            "user_id": user["user_id"],
            "full_name": user["full_name"],
            "email": user["email"],
            "role": user["role"],
            "company_name": user["company_name"],
            "phone": user["phone"]
        }
    }

def hash_otp_code(email: str, otp_code: str) -> str:
    return hashlib.sha256(f"{email.lower().strip()}:{otp_code.strip()}".encode("utf-8")).hexdigest()


@app.post("/api/auth/send-otp")
def send_registration_otp(req: SendOtpRequest, request: Request = None):
    ip = client_ip(request)
    if is_rate_limited(otp_request_attempts, ip, 5, 60 * 60):
        raise HTTPException(status_code=429, detail="Too many verification requests. Please try again later.")

    email = req.email.lower().strip()
    if "@" not in email or "." not in email.split("@")[-1]:
        raise HTTPException(status_code=400, detail="Please enter a valid email address")

    conn = get_db()
    existing = conn.execute("SELECT user_id FROM users WHERE email = ?", (email,)).fetchone()
    if existing:
        conn.close()
        raise HTTPException(status_code=400, detail="Email is already registered")

    otp_code = f"{secrets.randbelow(900000) + 100000}"
    otp_hash = hash_otp_code(email, otp_code)
    expires_at = int(time.time()) + 600  # 10 minutes

    # Invalidate any prior unused OTPs for this email
    conn.execute("UPDATE email_otps SET used = 1 WHERE email = ? AND used = 0", (email,))
    conn.execute(
        "INSERT INTO email_otps (email, otp_hash, expires_at) VALUES (?, ?, ?)",
        (email, otp_hash, expires_at),
    )
    conn.commit()
    conn.close()

    try:
        delivery = send_otp_email(email, otp_code, req.full_name)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Failed to send verification email: {exc}")

    response = {
        "message": delivery["message"],
        "delivery_mode": delivery["delivery_mode"],
        "expires_in_seconds": 600,
    }
    return response


@app.post("/api/auth/register")
def register(req: RegisterRequest, response: Response = None):
    if req.role not in ('client', 'operator'):
        raise HTTPException(status_code=403, detail="Public registration is limited to client or operator accounts")

    errors = validate_password(req.password)
    if errors:
        raise HTTPException(status_code=400, detail=f"Password must contain: {', '.join(errors)}")

    email = req.email.lower().strip()
    otp_code = req.otp_code.strip()
    if not otp_code:
        raise HTTPException(status_code=400, detail="Email OTP verification code is required")

    conn = get_db()
    existing = conn.execute("SELECT user_id FROM users WHERE email = ?", (email,)).fetchone()
    if existing:
        conn.close()
        raise HTTPException(status_code=400, detail="Email is already registered")

    otp_row = conn.execute(
        """
        SELECT * FROM email_otps
        WHERE email = ? AND used = 0
        ORDER BY otp_id DESC
        LIMIT 1
        """,
        (email,),
    ).fetchone()

    if not otp_row:
        conn.close()
        raise HTTPException(status_code=400, detail="No active verification code found. Please request a new OTP.")

    if int(time.time()) > otp_row["expires_at"]:
        conn.execute("UPDATE email_otps SET used = 1 WHERE otp_id = ?", (otp_row["otp_id"],))
        conn.commit()
        conn.close()
        raise HTTPException(status_code=400, detail="Verification code has expired. Please request a new OTP.")

    if otp_row["attempts"] >= 5:
        conn.execute("UPDATE email_otps SET used = 1 WHERE otp_id = ?", (otp_row["otp_id"],))
        conn.commit()
        conn.close()
        raise HTTPException(status_code=400, detail="Too many failed attempts. Please request a new OTP.")

    expected_hash = hash_otp_code(email, otp_code)
    if not hmac.compare_digest(expected_hash, otp_row["otp_hash"]):
        conn.execute("UPDATE email_otps SET attempts = attempts + 1 WHERE otp_id = ?", (otp_row["otp_id"],))
        conn.commit()
        conn.close()
        raise HTTPException(status_code=400, detail="Invalid OTP code. Please check and try again.")

    # Mark OTP as verified/used and create user
    conn.execute("UPDATE email_otps SET used = 1 WHERE otp_id = ?", (otp_row["otp_id"],))
    hashed = hash_password(req.password)
    cursor = conn.cursor()
    initial_status = "active" if req.role == "client" else "pending"
    cursor.execute("""
    INSERT INTO users (full_name, email, password_hash, role, status, company_name, phone)
    VALUES (?, ?, ?, ?, ?, ?, ?)
    RETURNING user_id
    """, (req.full_name, email, hashed, req.role, initial_status, req.company_name, req.phone))
    user_id = cursor.fetchone()["user_id"]
    conn.commit()
    conn.close()

    if initial_status != "active":
        return {
            "token_type": None,
            "pending_verification": True,
            "message": "Operator account created and pending broker verification.",
            "user": {
                "user_id": user_id,
                "full_name": req.full_name,
                "email": email,
                "role": req.role,
                "company_name": req.company_name
            }
        }

    token = create_access_token({
        "user_id": user_id,
        "email": email,
        "role": req.role,
        "full_name": req.full_name
    })
    set_auth_cookie(response, token)

    return {
        "token_type": "bearer",
        "pending_verification": False,
        "user": {
            "user_id": user_id,
            "full_name": req.full_name,
            "email": email,
            "role": req.role,
            "company_name": req.company_name
        }
    }

@app.post("/api/auth/password-reset/request")
def request_password_reset(req: PasswordResetRequest, request: Request = None):
    ip = client_ip(request)
    if is_rate_limited(otp_request_attempts, ip, 5, 60 * 60):
        raise HTTPException(status_code=429, detail="Too many reset requests. Please try again later.")

    if os.getenv("SOVEREIGN_ENV", "development").lower() == "production" and (
        not os.getenv("SMTP_USER", "").strip() or not os.getenv("SMTP_PASS", "").strip()
    ):
        raise HTTPException(status_code=503, detail="Password reset delivery is not configured.")

    email = req.email.lower().strip()
    if "@" not in email or "." not in email.split("@")[-1]:
        raise HTTPException(status_code=400, detail="Please enter a valid email address")

    conn = get_db()
    user = conn.execute("SELECT user_id, full_name FROM users WHERE email = ?", (email,)).fetchone()
    if user:
        otp_code = f"{secrets.randbelow(900000) + 100000}"
        otp_hash = hash_otp_code(email, otp_code)
        expires_at = int(time.time()) + 600
        conn.execute("UPDATE email_otps SET used = 1 WHERE email = ? AND used = 0", (email,))
        conn.execute(
            "INSERT INTO email_otps (email, otp_hash, expires_at) VALUES (?, ?, ?)",
            (email, otp_hash, expires_at),
        )
        conn.commit()
        conn.close()
        try:
            delivery = send_otp_email(email, otp_code, user["full_name"])
            delivery_mode = delivery["delivery_mode"]
        except Exception as exc:
            raise HTTPException(status_code=500, detail=f"Failed to send password reset email: {exc}")
    else:
        conn.close()
        delivery_mode = "hidden"

    return {
        "message": "If an account exists for this email, a 6-digit password reset code will be sent.",
        "delivery_mode": delivery_mode,
        "expires_in_seconds": 600,
    }


@app.post("/api/auth/password-reset/confirm")
def confirm_password_reset(req: PasswordResetConfirm):
    email = req.email.lower().strip()
    otp_code = req.otp_code.strip()
    errors = validate_password(req.new_password)
    if errors:
        raise HTTPException(status_code=400, detail=f"Password must contain: {', '.join(errors)}")
    if not otp_code or len(otp_code) != 6 or not otp_code.isdigit():
        raise HTTPException(status_code=400, detail="Enter the 6-digit password reset code")

    conn = get_db()
    user = conn.execute("SELECT user_id FROM users WHERE email = ?", (email,)).fetchone()
    otp_row = conn.execute(
        """
        SELECT * FROM email_otps
        WHERE email = ? AND used = 0
        ORDER BY otp_id DESC
        LIMIT 1
        """,
        (email,),
    ).fetchone()

    if not user or not otp_row:
        conn.close()
        raise HTTPException(status_code=400, detail="No active reset code found. Please request a new code.")
    if int(time.time()) > otp_row["expires_at"]:
        conn.execute("UPDATE email_otps SET used = 1 WHERE otp_id = ?", (otp_row["otp_id"],))
        conn.commit()
        conn.close()
        raise HTTPException(status_code=400, detail="Reset code has expired. Please request a new one.")
    if otp_row["attempts"] >= 5:
        conn.execute("UPDATE email_otps SET used = 1 WHERE otp_id = ?", (otp_row["otp_id"],))
        conn.commit()
        conn.close()
        raise HTTPException(status_code=400, detail="Too many failed attempts. Please request a new code.")

    expected_hash = hash_otp_code(email, otp_code)
    if not hmac.compare_digest(expected_hash, otp_row["otp_hash"]):
        conn.execute("UPDATE email_otps SET attempts = attempts + 1 WHERE otp_id = ?", (otp_row["otp_id"],))
        conn.commit()
        conn.close()
        raise HTTPException(status_code=400, detail="Invalid reset code.")

    conn.execute("UPDATE email_otps SET used = 1 WHERE otp_id = ?", (otp_row["otp_id"],))
    conn.execute("UPDATE users SET password_hash = ? WHERE user_id = ?", (hash_password(req.new_password), user["user_id"]))
    conn.commit()
    conn.close()
    clear_failed_logins(email)
    return {"message": "Password reset successfully. You can now sign in."}

@app.post("/api/auth/logout")
def logout(response: Response):
    response.delete_cookie(key="access_token", path="/")
    return {"message": "Logged out"}

@app.get("/api/auth/me")
def get_me(user: Optional[dict] = Depends(get_current_user)):
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required")
    return {
        "user_id": user["user_id"],
        "full_name": user["full_name"],
        "email": user["email"],
        "role": user["role"],
        "company_name": user["company_name"],
        "phone": user["phone"]
    }

# ----------------- AIRPORT SEARCH ENDPOINTS -----------------

@app.get("/api/airports")
def search_airports(query: Optional[str] = Query(None, description="Search by IATA, ICAO, City, or Name")):
    conn = get_db()
    if not query or len(query.strip()) == 0:
        rows = conn.execute("SELECT * FROM airports ORDER BY is_major_fbo DESC, name ASC LIMIT 30").fetchall()
    else:
        q = f"%{query.strip()}%"
        rows = conn.execute("""
        SELECT * FROM airports 
        WHERE iata_code LIKE ? 
           OR icao_code LIKE ? 
           OR city LIKE ? 
           OR name LIKE ?
           OR country LIKE ?
        ORDER BY 
          CASE WHEN iata_code LIKE ? THEN 1
               WHEN icao_code LIKE ? THEN 2
               WHEN city LIKE ? THEN 3
               ELSE 4 END,
          is_major_fbo DESC
        LIMIT 25
        """, (q, q, q, q, q, q, q, q)).fetchall()
    conn.close()
    return [dict(r) for r in rows]

@app.get("/api/airports/{airport_id}")
def get_airport(airport_id: int):
    conn = get_db()
    row = conn.execute("SELECT * FROM airports WHERE airport_id = ?", (airport_id,)).fetchone()
    conn.close()
    if not row:
        raise HTTPException(status_code=404, detail="Airport not found")
    return dict(row)

# ----------------- AIRCRAFT CATALOG ENDPOINTS -----------------

@app.get("/api/aircraft")
def list_aircraft(
    seats: Optional[int] = None,
    category: Optional[str] = None,
    max_hourly_rate: Optional[float] = None,
    min_range: Optional[int] = None,
    availability_status: Optional[str] = None
):
    conn = get_db()
    query = """
    SELECT a.*, ap.iata_code as home_iata, ap.city as home_city, ap.name as home_airport_name,
           u.full_name as operator_name, u.company_name as operator_company
    FROM aircraft a
    LEFT JOIN airports ap ON a.home_base_airport_id = ap.airport_id
    LEFT JOIN users u ON a.operator_id = u.user_id
    WHERE 1=1
    """
    params = []
    if seats:
        query += " AND a.seats >= ?"
        params.append(seats)
    if category and category != "All":
        query += " AND a.category = ?"
        params.append(category)
    if max_hourly_rate:
        query += " AND a.hourly_rate <= ?"
        params.append(max_hourly_rate)
    if min_range:
        query += " AND a.range_nm >= ?"
        params.append(min_range)
    if availability_status:
        query += " AND a.availability_status = ?"
        params.append(availability_status)

    query += " ORDER BY a.hourly_rate ASC"
    rows = conn.execute(query, params).fetchall()
    conn.close()
    return [dict(r) for r in rows]

@app.get("/api/aircraft/{aircraft_id}")
def get_aircraft(aircraft_id: int):
    conn = get_db()
    row = conn.execute("""
    SELECT a.*, ap.iata_code as home_iata, ap.city as home_city, ap.name as home_airport_name,
           u.full_name as operator_name, u.company_name as operator_company
    FROM aircraft a
    LEFT JOIN airports ap ON a.home_base_airport_id = ap.airport_id
    LEFT JOIN users u ON a.operator_id = u.user_id
    WHERE a.aircraft_id = ?
    """, (aircraft_id,)).fetchone()
    conn.close()
    if not row:
        raise HTTPException(status_code=404, detail="Aircraft not found")
    return dict(row)

@app.post("/api/aircraft")
def create_aircraft(req: AircraftCreate, user: Optional[dict] = Depends(get_current_user)):
    require_roles(user, "operator")
    safe_image_url = validate_image_url(req.image_url)
    conn = get_db()
    operator_id = user["user_id"]
    cursor = conn.cursor()
    cursor.execute("""
    INSERT INTO aircraft (
        operator_id, tail_number, model, category, seats, range_nm, speed_knots,
        hourly_rate, home_base_airport_id, baggage_capacity_cuft, amenities, image_url
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    RETURNING aircraft_id
    """, (
        operator_id, req.tail_number, req.model, req.category, req.seats, req.range_nm,
        req.speed_knots, req.hourly_rate, req.home_base_airport_id, req.baggage_capacity_cuft,
        req.amenities, safe_image_url
    ))
    new_id = cursor.fetchone()["aircraft_id"]
    conn.commit()
    conn.close()
    return {"message": "Aircraft registered successfully", "aircraft_id": new_id}

@app.put("/api/aircraft/{aircraft_id}")
def update_aircraft(aircraft_id: int, req: AircraftUpdate, user: Optional[dict] = Depends(get_current_user)):
    require_roles(user, "operator", "broker")
    conn = get_db()
    existing = conn.execute("SELECT * FROM aircraft WHERE aircraft_id = ?", (aircraft_id,)).fetchone()
    if not existing:
        conn.close()
        raise HTTPException(status_code=404, detail="Aircraft not found")
    if user["role"] == "operator" and existing["operator_id"] != user["user_id"]:
        conn.close()
        raise HTTPException(status_code=403, detail="You can only modify your own aircraft")

    if req.availability_status and req.availability_status not in ("available", "maintenance", "chartered"):
        conn.close()
        raise HTTPException(status_code=400, detail="Invalid availability status")

    new_rate = req.hourly_rate if req.hourly_rate is not None else existing["hourly_rate"]
    new_status = req.availability_status if req.availability_status is not None else existing["availability_status"]
    new_seats = req.seats if req.seats is not None else existing["seats"]
    new_amenities = req.amenities if req.amenities is not None else existing["amenities"]

    conn.execute("""
    UPDATE aircraft
    SET hourly_rate = ?, availability_status = ?, seats = ?, amenities = ?
    WHERE aircraft_id = ?
    """, (new_rate, new_status, new_seats, new_amenities, aircraft_id))
    conn.commit()
    conn.close()
    return {"message": "Aircraft updated successfully", "aircraft_id": aircraft_id}

@app.delete("/api/aircraft/{aircraft_id}")
def delete_aircraft(aircraft_id: int, user: Optional[dict] = Depends(get_current_user)):
    require_roles(user, "operator", "broker")
    conn = get_db()
    existing = conn.execute("SELECT operator_id FROM aircraft WHERE aircraft_id = ?", (aircraft_id,)).fetchone()
    if not existing:
        conn.close()
        raise HTTPException(status_code=404, detail="Aircraft not found")
    if user["role"] == "operator" and existing["operator_id"] != user["user_id"]:
        conn.close()
        raise HTTPException(status_code=403, detail="You can only delete your own aircraft")
    try:
        cur = conn.execute("DELETE FROM aircraft WHERE aircraft_id = ?", (aircraft_id,))
        conn.commit()
    except (sqlite3.IntegrityError, PostgresIntegrityError):
        conn.close()
        raise HTTPException(status_code=400, detail="Cannot delete aircraft linked to active quotes or empty legs")
    conn.close()
    if cur.rowcount == 0:
        raise HTTPException(status_code=404, detail="Aircraft not found")
    return {"message": "Aircraft removed from fleet", "aircraft_id": aircraft_id}

# ----------------- QUOTE CALCULATOR & PRICING -----------------

@app.post("/api/quotes/calculate")
def calculate_quote(req: QuoteCalculationRequest):
    conn = get_db()
    origin = conn.execute("SELECT * FROM airports WHERE airport_id = ?", (req.origin_airport_id,)).fetchone()
    dest = conn.execute("SELECT * FROM airports WHERE airport_id = ?", (req.destination_airport_id,)).fetchone()

    if not origin or not dest:
        conn.close()
        raise HTTPException(status_code=404, detail="Origin or Destination airport not found")

    origin_dict = dict(origin)
    dest_dict = dict(dest)

    distance_nm = haversine_distance_nm(
        origin_dict["latitude"], origin_dict["longitude"],
        dest_dict["latitude"], dest_dict["longitude"]
    )

    all_airports = [dict(r) for r in conn.execute("SELECT * FROM airports").fetchall()]

    quotes_by_aircraft = []
    # If specific aircraft selected, calculate for that aircraft; otherwise calculate options across categories
    aircraft_query = "SELECT * FROM aircraft"
    params = []
    if req.aircraft_id:
        aircraft_query += " WHERE aircraft_id = ?"
        params.append(req.aircraft_id)
    else:
        aircraft_query += " WHERE seats >= ? AND availability_status = 'available'"
        params.append(req.passenger_count)

    aircraft_rows = conn.execute(aircraft_query, params).fetchall()
    conn.close()

    for ac in aircraft_rows:
        ac_dict = dict(ac)
        fuel_stops = find_fuel_stops(origin_dict, dest_dict, ac_dict["range_nm"], all_airports)
        if not is_route_feasible(distance_nm, ac_dict["range_nm"], fuel_stops):
            if req.aircraft_id:
                raise HTTPException(status_code=400, detail=f"{ac_dict['model']} cannot reach this route even with refueling stops.")
            continue
        
        # Total distance across all legs if fuel stops are required
        total_distance_nm = distance_nm
        if fuel_stops:
            waypoints = [origin_dict] + fuel_stops + [dest_dict]
            total_distance_nm = round(sum(
                haversine_distance_nm(
                    waypoints[i]["latitude"], waypoints[i]["longitude"],
                    waypoints[i + 1]["latitude"], waypoints[i + 1]["longitude"]
                )
                for i in range(len(waypoints) - 1)
            ), 1)

        flight_time_h = estimate_flight_time_hours(
            total_distance_nm, 
            ac_dict["speed_knots"],
            takeoff_landing_buffer_hours=0.5 + (0.75 * len(fuel_stops))
        )

        gst_rate = 0.18 if (origin_dict.get("country") == "India" and dest_dict.get("country") == "India") else 0.0
        pricing = calculate_quote_pricing(
            distance_nm=total_distance_nm,
            flight_time_hours=flight_time_h,
            hourly_rate=ac_dict["hourly_rate"],
            commission_rate=req.commission_rate,
            num_fuel_stops=len(fuel_stops),
            round_trip=req.round_trip,
            gst_rate=gst_rate,
        )
        co2_metrics = estimate_co2_metrics(pricing["flight_time_hours"], ac_dict["category"])

        quotes_by_aircraft.append({
            "aircraft": ac_dict,
            "origin": origin_dict,
            "destination": dest_dict,
            "direct_distance_nm": distance_nm,
            "route_distance_nm": total_distance_nm,
            "fuel_stops_required": len(fuel_stops) > 0,
            "fuel_stops": fuel_stops,
            "flight_time_hours": pricing["flight_time_hours"],
            "round_trip": req.round_trip,
            "pricing": pricing,
            "co2_metrics": co2_metrics
        })

    # Sort by total price
    quotes_by_aircraft.sort(key=lambda x: x["pricing"]["total_price"])

    return {
        "origin": origin_dict,
        "destination": dest_dict,
        "direct_distance_nm": distance_nm,
        "options_count": len(quotes_by_aircraft),
        "options": quotes_by_aircraft
    }

# ----------------- CHARTER REQUESTS & BOOKING WORKFLOW -----------------

@app.get("/api/charter-requests")
def list_charter_requests(user: Optional[dict] = Depends(get_current_user)):
    require_roles(user, "client", "broker")
    conn = get_db()
    query = """
    SELECT r.*,
           o.name as origin_name, o.city as origin_city, o.iata_code as origin_iata, o.icao_code as origin_icao,
           o.latitude as origin_lat, o.longitude as origin_lon,
           d.name as dest_name, d.city as dest_city, d.iata_code as dest_iata, d.icao_code as dest_icao,
           d.latitude as dest_lat, d.longitude as dest_lon,
           u.full_name as client_name, u.email as client_email, u.company_name as client_company,
           (SELECT COUNT(*) FROM quotes q WHERE q.request_id = r.request_id) as quotes_count
    FROM charter_requests r
    JOIN airports o ON r.origin_airport_id = o.airport_id
    JOIN airports d ON r.destination_airport_id = d.airport_id
    JOIN users u ON r.client_id = u.user_id
    """
    params = []
    # If logged in as client, only see client's requests. If broker or operator, see all.
    if user and user["role"] == "client":
        query += " WHERE r.client_id = ?"
        params.append(user["user_id"])

    query += " ORDER BY r.request_id DESC"
    rows = conn.execute(query, params).fetchall()
    conn.close()
    return [dict(r) for r in rows]

@app.get("/api/charter-requests/{request_id}")
def get_charter_request(request_id: int, user: Optional[dict] = Depends(get_current_user)):
    require_roles(user, "client", "broker")
    conn = get_db()
    row = conn.execute("""
    SELECT r.*,
           o.name as origin_name, o.city as origin_city, o.iata_code as origin_iata, o.icao_code as origin_icao,
           o.latitude as origin_lat, o.longitude as origin_lon,
           d.name as dest_name, d.city as dest_city, d.iata_code as dest_iata, d.icao_code as dest_icao,
           d.latitude as dest_lat, d.longitude as dest_lon,
           u.full_name as client_name, u.email as client_email, u.company_name as client_company, u.phone as client_phone
    FROM charter_requests r
    JOIN airports o ON r.origin_airport_id = o.airport_id
    JOIN airports d ON r.destination_airport_id = d.airport_id
    JOIN users u ON r.client_id = u.user_id
    WHERE r.request_id = ?
    """, (request_id,)).fetchone()

    if not row:
        conn.close()
        raise HTTPException(status_code=404, detail="Charter request not found")
    if user["role"] == "client" and row["client_id"] != user["user_id"]:
        conn.close()
        raise HTTPException(status_code=403, detail="You can only view your own charter requests")

    quotes = conn.execute("""
    SELECT q.*, a.model as aircraft_model, a.category as aircraft_category, a.tail_number,
           a.seats as aircraft_seats, a.hourly_rate as aircraft_hourly_rate, a.image_url as aircraft_image_url,
           b.full_name as broker_name
    FROM quotes q
    JOIN aircraft a ON q.aircraft_id = a.aircraft_id
    LEFT JOIN users b ON q.broker_id = b.user_id
    WHERE q.request_id = ?
    ORDER BY q.quote_id DESC
    """, (request_id,)).fetchall()
    conn.close()

    req_data = dict(row)
    req_data["quotes"] = [dict(q) for q in quotes]
    return req_data

@app.post("/api/charter-requests")
def create_charter_request(req: CharterRequestCreate, user: Optional[dict] = Depends(get_current_user)):
    require_roles(user, "client")
    if req.return_at and req.return_at.strip() <= req.departure_at.strip():
        raise HTTPException(status_code=400, detail="Return date must be after departure date")
    conn = get_db()
    client_id = user["user_id"]
    cursor = conn.cursor()
    cursor.execute("""
    INSERT INTO charter_requests (
        client_id, origin_airport_id, destination_airport_id, departure_at,
        return_at, passenger_count, preferred_category, status, notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?)
    RETURNING request_id
    """, (
        client_id, req.origin_airport_id, req.destination_airport_id, req.departure_at,
        req.return_at, req.passenger_count, req.preferred_category, req.notes
    ))
    new_request_id = cursor.fetchone()["request_id"]
    conn.commit()
    conn.close()
    return {"message": "Charter request submitted successfully", "request_id": new_request_id}

class InstantBookRequest(BaseModel):
    origin_airport_id: int
    destination_airport_id: int
    aircraft_id: int
    departure_at: str
    return_at: Optional[str] = None
    passenger_count: int = Field(default=4, gt=0, le=500)
    preferred_category: Optional[str] = None
    notes: Optional[str] = None
    round_trip: bool = False


@app.post("/api/charter-requests/instant-book")
def instant_book_charter(req: InstantBookRequest, user: Optional[dict] = Depends(get_current_user)):
    require_roles(user, "client")
    if req.origin_airport_id == req.destination_airport_id:
        raise HTTPException(status_code=400, detail="Origin and destination cannot be identical")
    if req.return_at and req.return_at.strip() <= req.departure_at.strip():
        raise HTTPException(status_code=400, detail="Return date must be after departure date")

    conn = get_db()
    origin = conn.execute("SELECT * FROM airports WHERE airport_id = ?", (req.origin_airport_id,)).fetchone()
    dest = conn.execute("SELECT * FROM airports WHERE airport_id = ?", (req.destination_airport_id,)).fetchone()
    ac_row = conn.execute("SELECT * FROM aircraft WHERE aircraft_id = ?", (req.aircraft_id,)).fetchone()
    if not origin or not dest or not ac_row:
        conn.close()
        raise HTTPException(status_code=404, detail="Airport or Aircraft not found")

    all_airports = [dict(r) for r in conn.execute("SELECT * FROM airports").fetchall()]
    dist = haversine_distance_nm(origin["latitude"], origin["longitude"], dest["latitude"], dest["longitude"])
    fuel_stops = find_fuel_stops(dict(origin), dict(dest), ac_row["range_nm"], all_airports)
    if not is_route_feasible(dist, ac_row["range_nm"], fuel_stops):
        conn.close()
        raise HTTPException(status_code=400, detail=f"{ac_row['model']} cannot reach this route even with refueling stops.")
    total_dist = dist
    if fuel_stops:
        waypoints = [dict(origin)] + fuel_stops + [dict(dest)]
        total_dist = round(sum(
            haversine_distance_nm(
                waypoints[i]["latitude"], waypoints[i]["longitude"],
                waypoints[i + 1]["latitude"], waypoints[i + 1]["longitude"]
            )
            for i in range(len(waypoints) - 1)
        ), 1)

    is_round_trip = req.round_trip or bool(req.return_at)
    flight_time_h = estimate_flight_time_hours(total_dist, ac_row["speed_knots"], 0.5 + (0.75 * len(fuel_stops)))
    commission_rate = 0.08
    gst_rate = 0.18 if (origin["country"] == "India" and dest["country"] == "India") else 0.0
    pricing = calculate_quote_pricing(total_dist, flight_time_h, ac_row["hourly_rate"], commission_rate, len(fuel_stops), is_round_trip, gst_rate=gst_rate)

    cursor = conn.cursor()
    cursor.execute("""
    INSERT INTO charter_requests (
        client_id, origin_airport_id, destination_airport_id, departure_at,
        return_at, passenger_count, preferred_category, status, notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 'quoted', ?)
    RETURNING request_id
    """, (
        user["user_id"], req.origin_airport_id, req.destination_airport_id, req.departure_at,
        req.return_at, req.passenger_count, req.preferred_category or ac_row["category"], req.notes
    ))
    new_request_id = cursor.fetchone()["request_id"]
    cursor.execute("""
    INSERT INTO quotes (
        request_id, aircraft_id, broker_id, distance_nm, flight_time_hours,
        base_price, commission_amount, commission_rate, total_price,
        fuel_stops, status, approved_at
    ) VALUES (?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, 'approved', CURRENT_TIMESTAMP)
    RETURNING quote_id
    """, (
        new_request_id, req.aircraft_id, total_dist, pricing["flight_time_hours"],
        pricing["base_price"], pricing["commission_amount"], commission_rate,
        pricing["total_price"], json.dumps(fuel_stops)
    ))
    new_quote_id = cursor.fetchone()["quote_id"]
    conn.commit()
    conn.close()
    return {
        "message": "Charter mission request and instant quote created",
        "request_id": new_request_id,
        "quote_id": new_quote_id,
        "total_price": pricing["total_price"],
    }


@app.put("/api/charter-requests/{request_id}/status")
def update_charter_request_status(request_id: int, status_update: dict, user: Optional[dict] = Depends(get_current_user)):
    require_roles(user, "broker")
    new_status = status_update.get("status")
    if new_status not in ('pending', 'quoted', 'confirmed', 'completed', 'cancelled'):
        raise HTTPException(status_code=400, detail="Invalid status transition")
    
    conn = get_db()
    cur = conn.execute("UPDATE charter_requests SET status = ? WHERE request_id = ?", (new_status, request_id))
    conn.commit()
    conn.close()
    if cur.rowcount == 0:
        raise HTTPException(status_code=404, detail="Charter request not found")
    return {"message": f"Request status updated to {new_status}", "request_id": request_id, "status": new_status}

@app.put("/api/charter-requests/{request_id}/cancel")
def cancel_charter_request(request_id: int, user: Optional[dict] = Depends(get_current_user)):
    require_roles(user, "client", "broker")
    conn = get_db()
    row = conn.execute("SELECT * FROM charter_requests WHERE request_id = ?", (request_id,)).fetchone()
    if not row:
        conn.close()
        raise HTTPException(status_code=404, detail="Charter request not found")
    if user["role"] == "client" and row["client_id"] != user["user_id"]:
        conn.close()
        raise HTTPException(status_code=403, detail="You can only cancel your own charter requests")
    if row["status"] in ("confirmed", "completed", "cancelled"):
        conn.close()
        raise HTTPException(status_code=400, detail=f"Cannot cancel a {row['status']} charter request")
    conn.execute("UPDATE charter_requests SET status = 'cancelled' WHERE request_id = ?", (request_id,))
    conn.commit()
    conn.close()
    return {"message": "Charter request cancelled", "request_id": request_id, "status": "cancelled"}

# ----------------- QUOTES & BROKER APPROVALS -----------------

@app.get("/api/quotes")
def list_quotes(user: Optional[dict] = Depends(get_current_user)):
    require_roles(user, "broker")
    conn = get_db()
    quotes = conn.execute("""
    SELECT q.*,
           r.departure_at, r.passenger_count, r.status as request_status,
           o.city as origin_city, o.iata_code as origin_iata,
           d.city as dest_city, d.iata_code as dest_iata,
           a.model as aircraft_model, a.category as aircraft_category, a.tail_number,
           u.full_name as client_name, b.full_name as broker_name
    FROM quotes q
    JOIN charter_requests r ON q.request_id = r.request_id
    JOIN airports o ON r.origin_airport_id = o.airport_id
    JOIN airports d ON r.destination_airport_id = d.airport_id
    JOIN aircraft a ON q.aircraft_id = a.aircraft_id
    JOIN users u ON r.client_id = u.user_id
    LEFT JOIN users b ON q.broker_id = b.user_id
    ORDER BY q.quote_id DESC
    """).fetchall()
    conn.close()
    return [dict(q) for q in quotes]

@app.post("/api/quotes")
def create_quote(quote: QuoteCreate, user: Optional[dict] = Depends(get_current_user)):
    require_roles(user, "broker")
    conn = get_db()
    req_row = conn.execute("SELECT * FROM charter_requests WHERE request_id = ?", (quote.request_id,)).fetchone()
    ac_row = conn.execute("SELECT * FROM aircraft WHERE aircraft_id = ?", (quote.aircraft_id,)).fetchone()

    if not req_row or not ac_row:
        conn.close()
        raise HTTPException(status_code=404, detail="Request or Aircraft not found")

    origin = conn.execute("SELECT * FROM airports WHERE airport_id = ?", (req_row["origin_airport_id"],)).fetchone()
    dest = conn.execute("SELECT * FROM airports WHERE airport_id = ?", (req_row["destination_airport_id"],)).fetchone()
    all_airports = [dict(r) for r in conn.execute("SELECT * FROM airports").fetchall()]

    dist = haversine_distance_nm(origin["latitude"], origin["longitude"], dest["latitude"], dest["longitude"])
    fuel_stops = find_fuel_stops(dict(origin), dict(dest), ac_row["range_nm"], all_airports)
    total_dist = dist
    if fuel_stops:
        waypoints = [dict(origin)] + fuel_stops + [dict(dest)]
        total_dist = round(sum(
            haversine_distance_nm(
                waypoints[i]["latitude"], waypoints[i]["longitude"],
                waypoints[i + 1]["latitude"], waypoints[i + 1]["longitude"]
            )
            for i in range(len(waypoints) - 1)
        ), 1)

    is_round_trip = quote.round_trip or bool(req_row["return_at"])
    flight_time_h = estimate_flight_time_hours(total_dist, ac_row["speed_knots"], 0.5 + (0.75 * len(fuel_stops)))
    commission_rate = quote.commission_rate if user["role"] == "broker" else 0.08
    gst_rate = 0.18 if (origin["country"] == "India" and dest["country"] == "India") else 0.0
    pricing = calculate_quote_pricing(total_dist, flight_time_h, ac_row["hourly_rate"], commission_rate, len(fuel_stops), is_round_trip, gst_rate=gst_rate)

    broker_id = user["user_id"] if user["role"] == "broker" else 3
    cursor = conn.cursor()
    cursor.execute("""
    INSERT INTO quotes (
        request_id, aircraft_id, broker_id, distance_nm, flight_time_hours,
        base_price, commission_amount, commission_rate, total_price,
        fuel_stops, status, approved_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
    RETURNING quote_id
    """, (
        quote.request_id, quote.aircraft_id, broker_id, total_dist, pricing["flight_time_hours"],
        pricing["base_price"], pricing["commission_amount"], commission_rate,
        pricing["total_price"], json.dumps(fuel_stops), quote.status
    ))
    quote_id = cursor.fetchone()["quote_id"]
    
    # Auto-update request status to 'quoted'
    conn.execute("UPDATE charter_requests SET status = 'quoted' WHERE request_id = ?", (quote.request_id,))
    conn.commit()
    conn.close()

    return {"message": "Quote prepared and generated", "quote_id": quote_id}

@app.put("/api/quotes/{quote_id}/approve")
def approve_quote(quote_id: int, user: Optional[dict] = Depends(get_current_user)):
    require_roles(user, "broker")
    conn = get_db()
    broker_id = user["user_id"]
    conn.execute("""
    UPDATE quotes 
    SET status = 'approved', broker_id = ?, approved_at = CURRENT_TIMESTAMP 
    WHERE quote_id = ?
    """, (broker_id, quote_id))
    
    quote_row = conn.execute("SELECT request_id FROM quotes WHERE quote_id = ?", (quote_id,)).fetchone()
    if quote_row:
        conn.execute("UPDATE charter_requests SET status = 'quoted' WHERE request_id = ?", (quote_row["request_id"],))

    conn.commit()
    conn.close()
    return {"message": "Quote approved by broker", "quote_id": quote_id}

@app.put("/api/quotes/{quote_id}/accept")
def accept_quote(quote_id: int, user: Optional[dict] = Depends(get_current_user)):
    require_roles(user, "client")
    conn = get_db()
    quote_row = conn.execute("""
        SELECT q.*, r.client_id
        FROM quotes q
        JOIN charter_requests r ON r.request_id = q.request_id
        WHERE q.quote_id = ?
    """, (quote_id,)).fetchone()
    if not quote_row:
        conn.close()
        raise HTTPException(status_code=404, detail="Quote not found")
    if quote_row["client_id"] != user["user_id"]:
        conn.close()
        raise HTTPException(status_code=403, detail="You can only accept quotes for your own charter requests")

    conn.execute("UPDATE quotes SET status = 'accepted' WHERE quote_id = ?", (quote_id,))
    conn.execute("UPDATE charter_requests SET status = 'confirmed' WHERE request_id = ?", (quote_row["request_id"],))
    conn.commit()
    conn.close()
    return {"message": "Quote accepted. Booking status updated to CONFIRMED.", "quote_id": quote_id}

@app.put("/api/quotes/{quote_id}/reject")
def reject_quote(quote_id: int, user: Optional[dict] = Depends(get_current_user)):
    require_roles(user, "client", "broker")
    conn = get_db()
    quote_row = conn.execute("""
        SELECT q.*, r.client_id
        FROM quotes q
        JOIN charter_requests r ON r.request_id = q.request_id
        WHERE q.quote_id = ?
    """, (quote_id,)).fetchone()
    if not quote_row:
        conn.close()
        raise HTTPException(status_code=404, detail="Quote not found")
    if user["role"] == "client" and quote_row["client_id"] != user["user_id"]:
        conn.close()
        raise HTTPException(status_code=403, detail="You can only reject quotes for your own charter requests")
    conn.execute("UPDATE quotes SET status = 'rejected' WHERE quote_id = ?", (quote_id,))
    conn.commit()
    conn.close()
    return {"message": "Quote marked as rejected", "quote_id": quote_id}

# ----------------- PDF QUOTE DOWNLOAD -----------------

@app.get("/api/quotes/{quote_id}/pdf")
def download_quote_pdf(quote_id: int, user: Optional[dict] = Depends(get_current_user)):
    require_roles(user, "client", "broker")
    conn = get_db()
    quote = conn.execute("""
    SELECT q.*,
           r.client_id,
           r.departure_at, r.passenger_count, r.notes as request_notes,
           o.name as origin_name, o.city as origin_city, o.country as origin_country, o.iata_code as origin_iata, o.icao_code as origin_icao,
           d.name as dest_name, d.city as dest_city, d.country as dest_country, d.iata_code as dest_iata, d.icao_code as dest_icao,
           a.model as aircraft_model, a.category as aircraft_category, a.tail_number,
           a.seats as aircraft_seats, a.range_nm as aircraft_range, a.speed_knots as aircraft_speed,
           a.hourly_rate as aircraft_hourly_rate, a.amenities as aircraft_amenities,
           u.full_name as client_name, u.email as client_email, u.company_name as client_company
    FROM quotes q
    JOIN charter_requests r ON q.request_id = r.request_id
    JOIN airports o ON r.origin_airport_id = o.airport_id
    JOIN airports d ON r.destination_airport_id = d.airport_id
    JOIN aircraft a ON q.aircraft_id = a.aircraft_id
    JOIN users u ON r.client_id = u.user_id
    WHERE q.quote_id = ?
    """, (quote_id,)).fetchone()
    conn.close()

    if not quote:
        raise HTTPException(status_code=404, detail="Quote not found")
    if user["role"] == "client" and quote["client_id"] != user["user_id"]:
        raise HTTPException(status_code=403, detail="You can only download your own quotes")

    fuel_stops = []
    try:
        if quote["fuel_stops"]:
            fuel_stops = json.loads(quote["fuel_stops"])
    except Exception:
        fuel_stops = []

    quote_dict = {
        "quote_id": quote["quote_id"],
        "client_name": quote["client_name"],
        "departure_at": quote["departure_at"],
        "passenger_count": quote["passenger_count"],
        "distance_nm": quote["distance_nm"],
        "flight_time_hours": quote["flight_time_hours"],
        "base_price": quote["base_price"],
        "commission_amount": quote["commission_amount"],
        "commission_rate": quote["commission_rate"],
        "total_price": quote["total_price"],
        "status": quote["status"],
        "approved_at": quote["approved_at"],
        "origin": {
            "name": quote["origin_name"],
            "city": quote["origin_city"],
            "country": quote["origin_country"],
            "iata_code": quote["origin_iata"],
            "icao_code": quote["origin_icao"]
        },
        "destination": {
            "name": quote["dest_name"],
            "city": quote["dest_city"],
            "country": quote["dest_country"],
            "iata_code": quote["dest_iata"],
            "icao_code": quote["dest_icao"]
        },
        "aircraft": {
            "model": quote["aircraft_model"],
            "category": quote["aircraft_category"],
            "tail_number": quote["tail_number"],
            "seats": quote["aircraft_seats"],
            "range_nm": quote["aircraft_range"],
            "speed_knots": quote["aircraft_speed"],
            "hourly_rate": quote["aircraft_hourly_rate"],
            "amenities": quote["aircraft_amenities"]
        },
        "fuel_stops": fuel_stops
    }

    pdf_bytes = generate_charter_quote_pdf(quote_dict)
    filename = f"Sovereign_Charter_Quote_QUO{quote_id:04d}.pdf"

    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )

# ----------------- EMPTY-LEGS MARKETPLACE -----------------

@app.get("/api/empty-legs")
def list_empty_legs(
    origin_city: Optional[str] = None,
    dest_city: Optional[str] = None,
    min_seats: Optional[int] = None,
    max_price: Optional[float] = None
):
    conn = get_db()
    query = """
    SELECT el.*,
           o.name as origin_name, o.city as origin_city, o.iata_code as origin_iata, o.icao_code as origin_icao,
           o.latitude as origin_lat, o.longitude as origin_lon,
           d.name as dest_name, d.city as dest_city, d.iata_code as dest_iata, d.icao_code as dest_icao,
           d.latitude as dest_lat, d.longitude as dest_lon,
           a.model as aircraft_model, a.category as aircraft_category, a.tail_number,
           a.seats as aircraft_seats, a.image_url as aircraft_image_url,
           u.full_name as operator_name, u.company_name as operator_company
    FROM empty_legs el
    JOIN airports o ON el.origin_airport_id = o.airport_id
    JOIN airports d ON el.destination_airport_id = d.airport_id
    JOIN aircraft a ON el.aircraft_id = a.aircraft_id
    JOIN users u ON el.operator_id = u.user_id
    WHERE el.status = 'available'
    """
    params = []
    if origin_city:
        query += " AND (o.city LIKE ? OR o.iata_code LIKE ?)"
        params.extend([f"%{origin_city}%", f"%{origin_city}%"])
    if dest_city:
        query += " AND (d.city LIKE ? OR d.iata_code LIKE ?)"
        params.extend([f"%{dest_city}%", f"%{dest_city}%"])
    if min_seats:
        query += " AND el.available_seats >= ?"
        params.append(min_seats)
    if max_price:
        query += " AND el.discount_price <= ?"
        params.append(max_price)

    query += " ORDER BY el.discount_price ASC"
    rows = conn.execute(query, params).fetchall()
    conn.close()
    return [dict(r) for r in rows]

@app.post("/api/empty-legs")
def create_empty_leg(deal: EmptyLegCreate, user: Optional[dict] = Depends(get_current_user)):
    require_roles(user, "operator")
    if deal.discount_price >= deal.regular_price:
        raise HTTPException(status_code=400, detail="Discount price must be lower than regular price")
    conn = get_db()
    aircraft = conn.execute(
        "SELECT operator_id FROM aircraft WHERE aircraft_id = ?",
        (deal.aircraft_id,),
    ).fetchone()
    if not aircraft:
        conn.close()
        raise HTTPException(status_code=404, detail="Aircraft not found")
    if aircraft["operator_id"] != user["user_id"]:
        conn.close()
        raise HTTPException(status_code=403, detail="You can only publish deals for your own aircraft")
    operator_id = user["user_id"]
    cursor = conn.cursor()
    cursor.execute("""
    INSERT INTO empty_legs (
        operator_id, aircraft_id, origin_airport_id, destination_airport_id,
        departure_window, available_seats, regular_price, discount_price, status, notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'available', ?)
    RETURNING empty_leg_id
    """, (
        operator_id, deal.aircraft_id, deal.origin_airport_id, deal.destination_airport_id,
        deal.departure_window, deal.available_seats, deal.regular_price, deal.discount_price, deal.notes
    ))
    new_id = cursor.fetchone()["empty_leg_id"]
    conn.commit()
    conn.close()
    return {"message": "Empty-leg deal published successfully", "empty_leg_id": new_id}

@app.put("/api/empty-legs/{deal_id}/book")
def book_empty_leg(deal_id: int, user: Optional[dict] = Depends(get_current_user)):
    require_roles(user, "client")
    conn = get_db()
    cur = conn.execute(
        "UPDATE empty_legs SET status = 'booked' WHERE empty_leg_id = ? AND status = 'available'",
        (deal_id,)
    )
    conn.commit()
    if cur.rowcount == 0:
        existing = conn.execute("SELECT status FROM empty_legs WHERE empty_leg_id = ?", (deal_id,)).fetchone()
        conn.close()
        if not existing:
            raise HTTPException(status_code=404, detail="Empty-leg deal not found")
        raise HTTPException(status_code=409, detail="This empty-leg deal is no longer available")
    conn.close()
    return {"message": "Empty-leg flight successfully reserved!", "empty_leg_id": deal_id}

@app.delete("/api/empty-legs/{deal_id}")
def delete_empty_leg(deal_id: int, user: Optional[dict] = Depends(get_current_user)):
    require_roles(user, "operator", "broker")
    conn = get_db()
    existing = conn.execute(
        "SELECT operator_id FROM empty_legs WHERE empty_leg_id = ?",
        (deal_id,),
    ).fetchone()
    if not existing:
        conn.close()
        raise HTTPException(status_code=404, detail="Empty leg deal not found")
    if user["role"] == "operator" and existing["operator_id"] != user["user_id"]:
        conn.close()
        raise HTTPException(status_code=403, detail="You can only delete your own empty-leg deals")
    cur = conn.execute("DELETE FROM empty_legs WHERE empty_leg_id = ?", (deal_id,))
    conn.commit()
    conn.close()
    if cur.rowcount == 0:
        raise HTTPException(status_code=404, detail="Empty leg deal not found")
    return {"message": "Empty-leg deal removed", "empty_leg_id": deal_id}

# ----------------- USER & OPERATOR VERIFICATION -----------------

@app.get("/api/users")
def list_users(user: Optional[dict] = Depends(get_current_user)):
    require_roles(user, "broker")
    conn = get_db()
    rows = conn.execute("""
    SELECT user_id, full_name, email, role, status, company_name, phone, created_at
    FROM users
    ORDER BY role ASC, user_id ASC
    """).fetchall()
    conn.close()
    return [dict(r) for r in rows]

@app.put("/api/users/{user_id}/status")
def update_user_status(user_id: int, payload: dict, user: Optional[dict] = Depends(get_current_user)):
    require_roles(user, "broker")
    new_status = payload.get("status")
    if new_status not in ("active", "verified", "pending", "suspended"):
        raise HTTPException(status_code=400, detail="Invalid user status")
    conn = get_db()
    cur = conn.execute("UPDATE users SET status = ? WHERE user_id = ?", (new_status, user_id))
    conn.commit()
    conn.close()
    if cur.rowcount == 0:
        raise HTTPException(status_code=404, detail="User not found")
    return {"message": f"User status updated to {new_status}", "user_id": user_id, "status": new_status}

# ----------------- ANALYTICS & DASHBOARD STATS -----------------

@app.get("/api/public-stats")
def get_public_stats():
    conn = get_db()
    total_aircraft = conn.execute("SELECT COUNT(*) AS count FROM aircraft").fetchone()["count"]
    active_empty_legs = conn.execute("SELECT COUNT(*) AS count FROM empty_legs WHERE status = 'available'").fetchone()["count"]
    conn.close()
    return {
        "total_aircraft": total_aircraft,
        "active_empty_legs": active_empty_legs,
    }


@app.get("/api/stats")
def get_dashboard_stats(user: Optional[dict] = Depends(get_current_user)):
    require_roles(user, "broker")
    conn = get_db()
    total_requests = conn.execute("SELECT COUNT(*) AS count FROM charter_requests").fetchone()["count"]
    pending_requests = conn.execute("SELECT COUNT(*) AS count FROM charter_requests WHERE status = 'pending'").fetchone()["count"]
    confirmed_bookings = conn.execute("SELECT COUNT(*) AS count FROM charter_requests WHERE status = 'confirmed'").fetchone()["count"]
    total_aircraft = conn.execute("SELECT COUNT(*) AS count FROM aircraft").fetchone()["count"]
    active_empty_legs = conn.execute("SELECT COUNT(*) AS count FROM empty_legs WHERE status = 'available'").fetchone()["count"]
    total_revenue = conn.execute("SELECT SUM(total_price) AS value FROM quotes WHERE status IN ('accepted', 'approved')").fetchone()["value"] or 0.0
    total_commission = conn.execute("SELECT SUM(commission_amount) AS value FROM quotes WHERE status IN ('accepted', 'approved')").fetchone()["value"] or 0.0
    conn.close()

    return {
        "total_requests": total_requests,
        "pending_requests": pending_requests,
        "confirmed_bookings": confirmed_bookings,
        "total_aircraft": total_aircraft,
        "active_empty_legs": active_empty_legs,
        "total_revenue": round(total_revenue, 2),
        "total_commission": round(total_commission, 2)
    }


# Serve built React frontend in single-service production deployments
FRONTEND_DIST = Path(__file__).resolve().parent.parent / "frontend" / "dist"
if FRONTEND_DIST.is_dir():
    assets_dir = FRONTEND_DIST / "assets"
    if assets_dir.is_dir():
        app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="assets")
    for static_sub in ("aircraft", "videos"):
        sub_dir = FRONTEND_DIST / static_sub
        if sub_dir.is_dir():
            app.mount(f"/{static_sub}", StaticFiles(directory=str(sub_dir)), name=static_sub)

    @app.get("/{full_path:path}", include_in_schema=False)
    def serve_spa(full_path: str):
        if full_path.startswith("api/"):
            raise HTTPException(status_code=404, detail="Not found")
        candidate = (FRONTEND_DIST / full_path).resolve()
        if full_path and candidate.is_file() and FRONTEND_DIST.resolve() in candidate.parents:
            return FileResponse(str(candidate))
        return FileResponse(str(FRONTEND_DIST / "index.html"))


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)
