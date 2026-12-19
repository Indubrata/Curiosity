"""SQLite accounts, revocable sessions, and resource ownership."""
import hashlib
import hmac
import json
import os
from pathlib import Path
import re
import secrets
import sqlite3
import time
import smtplib
import logging
import httpx
from email.message import EmailMessage
from contextlib import contextmanager, closing

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel, Field
from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parents[1] / ".env")
logger = logging.getLogger(__name__)

DB_PATH = Path(os.environ.get("AUTH_DB_PATH", Path(os.getenv("SLCM_DATA_DIR", Path(__file__).resolve().parents[1])) / "accounts.sqlite3"))
COOKIE = "rag_session"
TTL = 7 * 24 * 3600
router = APIRouter()

@contextmanager
def database():
    with closing(sqlite3.connect(DB_PATH, timeout=30)) as db, db:
        db.execute("PRAGMA foreign_keys=ON")
        db.executescript('''
        CREATE TABLE IF NOT EXISTS attempts (client TEXT NOT NULL, at REAL NOT NULL);
        CREATE TABLE IF NOT EXISTS otps (email TEXT NOT NULL, purpose TEXT NOT NULL, digest TEXT NOT NULL, expires REAL NOT NULL, tries INTEGER NOT NULL DEFAULT 0, sent REAL NOT NULL, PRIMARY KEY(email,purpose));
        CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, password TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS profiles (user_id TEXT PRIMARY KEY REFERENCES users(id), name TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), expires REAL NOT NULL);
        CREATE TABLE IF NOT EXISTS resources (kind TEXT NOT NULL, id TEXT NOT NULL, user_id TEXT NOT NULL REFERENCES users(id), PRIMARY KEY(kind,id));
        CREATE TABLE IF NOT EXISTS saved (user_id TEXT NOT NULL REFERENCES users(id), key TEXT NOT NULL, value TEXT NOT NULL, PRIMARY KEY(user_id,key));
        ''')
        yield db


def password_hash(password, salt=None):
    salt = salt or secrets.token_hex(16)
    digest = hashlib.scrypt(password.encode(), salt=bytes.fromhex(salt), n=16384, r=8, p=1).hex()
    return salt + ":" + digest


def current_user(request: Request):
    token = request.cookies.get(COOKIE, "")
    with database() as db:
        row = db.execute("SELECT user_id FROM sessions WHERE token=? AND expires>?", (hashlib.sha256(token.encode()).hexdigest(), time.time())).fetchone()
    if not row:
        raise HTTPException(401, "Please log in.")
    if request.headers.get("X-User-ID", row[0]) != row[0]:
        raise HTTPException(401, "Account changed. Please log in again.")
    return row[0]


def owned_ids(user, kind="document"):
    with database() as db:
        return [r[0] for r in db.execute("SELECT id FROM resources WHERE user_id=? AND kind=?", (user, kind))]


def require_owner(user, kind, key):
    with database() as db:
        found = db.execute("SELECT 1 FROM resources WHERE user_id=? AND kind=? AND id=?", (user, kind, str(key))).fetchone()
    if not found:
        raise HTTPException(404, "Content not found.")


def claim(user, kind, key):
    with database() as db:
        db.execute("INSERT OR IGNORE INTO resources VALUES (?,?,?)", (kind, str(key), user))
        require = db.execute("SELECT user_id FROM resources WHERE kind=? AND id=?", (kind, str(key))).fetchone()
        if require[0] != user:
            raise HTTPException(404, "Content not found.")


class Login(BaseModel):
    user_id: str = Field(min_length=3, max_length=254)
    password: str = Field(min_length=1, max_length=128)


class Credentials(Login):
    password: str = Field(min_length=10, max_length=128)


class Profile(BaseModel):
    name: str = Field(min_length=1, max_length=80)


class Registration(Credentials, Profile):
    confirm_password: str = Field(min_length=10, max_length=128)
    otp: str = Field(min_length=6, max_length=6)

class OTPRequest(BaseModel):
    user_id: str = Field(max_length=254)
    purpose: str

class ResetPassword(Credentials):
    confirm_password: str
    otp: str = Field(min_length=6, max_length=6)

def email_address(value):
    value = value.strip().lower()
    if len(value) > 254 or not re.fullmatch(r"[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+", value):
        raise HTTPException(400, "Enter a valid email address.")
    return value

def send_otp(email, code):
    api_key = os.environ.get("BREVO_API_KEY")
    if api_key:
        sender = os.environ.get("BREVO_SENDER_EMAIL", "").strip()
        if not sender:
            logger.error("Verification email sender is not configured")
            raise HTTPException(503, "Email delivery is not configured.")
        try:
            response = httpx.post(
                "https://api.brevo.com/v3/smtp/email",
                headers={"api-key": api_key, "accept": "application/json"},
                json={
                    "sender": {"name": "Curiosity", "email": sender},
                    "to": [{"email": email}],
                    "subject": "Your Curiosity verification code",
                    "textContent": f"Your verification code is {code}. It expires in 10 minutes. Do not share it.",
                },
                timeout=15.0,
            )
            response.raise_for_status()
        except httpx.HTTPStatusError as exc:
            logger.error("Verification email provider rejected request (HTTP %s)", exc.response.status_code)
            raise HTTPException(503, "Unable to send the verification code. Please try again.") from None
        except httpx.RequestError:
            logger.error("Verification email provider could not be reached")
            raise HTTPException(503, "Unable to send the verification code. Please try again.") from None
        return
    password = os.environ.get("SMTP_APP_PASSWORD")
    if not password:
        raise HTTPException(503, "Email delivery is not configured.")
    message = EmailMessage()
    message['Subject'] = 'Your Curiosity verification code'
    message['From'] = 'indubratadas@gmail.com'
    message['To'] = email
    message.set_content(f'Your verification code is {code}. It expires in 10 minutes. Do not share it.')
    try:
        with smtplib.SMTP_SSL('smtp.gmail.com', 465, timeout=15) as smtp:
            smtp.login('indubratadas@gmail.com', password)
            smtp.send_message(message)
    except (OSError, smtplib.SMTPException):
        raise HTTPException(503, 'Unable to send the verification code. Please try again.')

@router.post('/auth/otp')
def request_otp(body: OTPRequest, request: Request):
    limit_auth(request)
    email = email_address(body.user_id)
    if body.purpose not in ('register', 'reset'):
        raise HTTPException(400, 'Invalid verification purpose.')
    with database() as db:
        existing = db.execute('SELECT 1 FROM users WHERE id=?', (email,)).fetchone()
        if body.purpose == 'register' and existing:
            raise HTTPException(409, 'That email is already registered.')
        previous = db.execute('SELECT sent FROM otps WHERE email=? AND purpose=?', (email, body.purpose)).fetchone()
        if previous and previous[0] > time.time()-60:
            raise HTTPException(429, 'Please wait a minute before requesting another code.')
        if body.purpose == 'reset' and not existing:
            raise HTTPException(404, 'REGISTRATION_NOT_FOUND')
        code = f'{secrets.randbelow(1000000):06d}'
        send_otp(email, code)
        db.execute('INSERT OR REPLACE INTO otps VALUES (?,?,?,?,?,?)', (email, body.purpose, password_hash(code), time.time()+600, 0, time.time()))
    return {'ok': True}

def verify_otp(db, email, purpose, code):
    row = db.execute('SELECT digest,expires,tries FROM otps WHERE email=? AND purpose=?', (email, purpose)).fetchone()
    if not row:
        raise HTTPException(400, "Request a new verification code for this email.")
    if row[1] <= time.time():
        raise HTTPException(400, "Your verification code has expired. Request a new code.")
    locked = "Too many incorrect codes. Request a new code."
    if row[2] >= 5:
        raise HTTPException(429, locked)
    valid = hmac.compare_digest(row[0], password_hash(code, row[0].split(':')[0]))
    if valid:
        db.execute('DELETE FROM otps WHERE email=? AND purpose=?', (email, purpose))
    else:
        db.execute('UPDATE otps SET tries=tries+1 WHERE email=? AND purpose=?', (email, purpose))
        db.commit()  # Keep failed attempts even when the request raises an error.
        if row[2] == 4:
            raise HTTPException(429, locked)
        raise HTTPException(400, "Incorrect verification code. Check the six digits and try again.")


def display_name(name):
    if not name.strip():
        raise HTTPException(400, "Enter your name.")
    return name.strip()


def limit_auth(request):
    client = request.client.host if request.client else "unknown"
    now = time.time()
    with database() as db:
        db.execute("BEGIN IMMEDIATE")
        db.execute("DELETE FROM attempts WHERE at<?", (now-300,))
        count = db.execute("SELECT count(*) FROM attempts WHERE client=?", (client,)).fetchone()[0]
        if count >= 20:
            raise HTTPException(429, "Too many requests. Try again in five minutes.")
        db.execute("INSERT INTO attempts VALUES (?,?)", (client, now))


def session_cookie_options(request):
    secure = os.environ.get("COOKIE_SECURE", "false").lower() == "true"
    android_origin = os.environ.get("ANDROID_ALLOWED_ORIGIN")
    android_request = bool(android_origin and request.headers.get("origin") == android_origin)
    if android_request and not secure:
        raise HTTPException(503, "Android sign-in requires secure cookies.")
    return {"httponly": True, "secure": secure, "samesite": "none" if android_request else "strict"}


def issue_session(db, user, request, response):
    options = session_cookie_options(request)
    previous = request.cookies.get(COOKIE, "")
    db.execute("DELETE FROM sessions WHERE token=? OR expires<=?", (hashlib.sha256(previous.encode()).hexdigest(), time.time()))
    token = secrets.token_urlsafe(32)
    db.execute("INSERT INTO sessions VALUES (?,?,?)", (hashlib.sha256(token.encode()).hexdigest(), user, time.time()+TTL))
    response.set_cookie(COOKIE, token, max_age=TTL, **options)
    return {"user_id": user}


@router.post("/auth/register")
def register(body: Registration, request: Request, response: Response):
    limit_auth(request)
    user = email_address(body.user_id)
    name = display_name(body.name)
    if body.password != body.confirm_password:
        raise HTTPException(400, "Passwords do not match.")
    hashed = password_hash(body.password)
    with database() as db:
        db.execute("BEGIN IMMEDIATE")
        verify_otp(db, user, 'register', body.otp)
        try:
            db.execute("INSERT INTO users VALUES (?,?)", (user, hashed))
        except sqlite3.IntegrityError:
            raise HTTPException(409, "That email is already registered.")
        db.execute("INSERT INTO profiles VALUES (?,?)", (user, name))
        return issue_session(db, user, request, response)

@router.post('/auth/reset-password')
def reset_password(body: ResetPassword, request: Request):
    limit_auth(request)
    user = email_address(body.user_id)
    if body.password != body.confirm_password:
        raise HTTPException(400, 'Passwords do not match.')
    with database() as db:
        db.execute("BEGIN IMMEDIATE")
        verify_otp(db, user, 'reset', body.otp)
        db.execute('UPDATE users SET password=? WHERE id=?', (password_hash(body.password), user))
        db.execute('DELETE FROM sessions WHERE user_id=?', (user,))
    return {'ok': True}


@router.post("/auth/login")
def login(body: Login, request: Request, response: Response):
    limit_auth(request)
    user = email_address(body.user_id)
    with database() as db:
        row = db.execute("SELECT password FROM users WHERE id=?", (user,)).fetchone()
        stored = row[0] if row else "00"*16 + ":" + "00"*64
        actual = password_hash(body.password, stored.split(":")[0])
        if not hmac.compare_digest(stored, actual):
            detail = "REGISTRATION_NOT_FOUND" if row is None else "INCORRECT_PASSWORD"
            raise HTTPException(401, detail)
        return issue_session(db, user, request, response)


@router.get("/auth/me")
def me(user=Depends(current_user)):
    with database() as db:
        row = db.execute("SELECT name FROM profiles WHERE user_id=?", (user,)).fetchone()
    return {"user_id": user, "name": row[0] if row else None}


@router.put("/auth/profile")
def update_profile(body: Profile, user=Depends(current_user)):
    name = display_name(body.name)
    with database() as db:
        db.execute("INSERT INTO profiles VALUES (?,?) ON CONFLICT(user_id) DO UPDATE SET name=excluded.name", (user, name))
    return {"name": name}


@router.post("/auth/logout")
def logout(request: Request, response: Response):
    options = session_cookie_options(request)
    with database() as db:
        db.execute("DELETE FROM sessions WHERE token=?", (hashlib.sha256(request.cookies.get(COOKIE, "").encode()).hexdigest(),))
    response.delete_cookie(COOKIE, **options)
    return {"ok": True}


KEYS = {"studyPanels", "subjects", "locations", "subjectLabels", "plans", "sessions", "reviews", "planFiles"}

@router.get("/workspace")
def workspace(user=Depends(current_user)):
    with database() as db:
        return {r[0]: json.loads(r[1]) for r in db.execute("SELECT key,value FROM saved WHERE user_id=?", (user,))}


@router.put("/workspace/{key}")
def save_workspace(key: str, body: dict, user=Depends(current_user)):
    if key not in KEYS or "value" not in body:
        raise HTTPException(400, "Invalid workspace field.")
    value = json.dumps(body["value"])
    if len(value.encode()) > 5 * 1024 * 1024:
        raise HTTPException(413, "Saved content is too large.")
    with database() as db:
        db.execute("INSERT INTO saved VALUES (?,?,?) ON CONFLICT(user_id,key) DO UPDATE SET value=excluded.value", (user, key, value))
    return {"ok": True}
