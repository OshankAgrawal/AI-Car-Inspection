"""
Robotronix Vehicle Platform - backend server.
Run:  uvicorn main:app --host 0.0.0.0 --port 8000      (from the server/ folder)

Stores the same records the web app uses (vehicles, events, bookings, expenses) in SQLite,
handles logins per business, keeps the handover timeline append-only and sealed,
stores handover videos/photos, and runs the AI model (ai_model/adapter.py).
"""
import hashlib, json, os, secrets, shutil, sqlite3
from datetime import datetime, timezone
from pathlib import Path

from fastapi import Depends, FastAPI, Header, HTTPException, Query, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from ai_model import adapter

BASE = Path(__file__).parent
DATA = BASE / "data"
MEDIA = DATA / "media"
MEDIA.mkdir(parents=True, exist_ok=True)
DB = DATA / "app.db"
DEMO_PASSWORD = os.getenv("DEMO_PASSWORD", "demo123")
COLS = ("vehicles", "events", "bookings", "expenses", "damages", "settings")
OWNERS = {"Owner", "General Manager", "Super Admin"}
MANAGERS = OWNERS | {"Branch Manager", "Transport Manager", "Workshop Manager"}

app = FastAPI(title="Robotronix Vehicle Platform API")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])


def db():
    con = sqlite3.connect(DB)
    con.row_factory = sqlite3.Row
    return con


with db() as con:
    con.executescript("""
    CREATE TABLE IF NOT EXISTS docs(col TEXT, id TEXT, scenario TEXT, data TEXT, PRIMARY KEY(col, id));
    CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, scenario TEXT, name TEXT, role TEXT, password TEXT,
        active INTEGER DEFAULT 1, UNIQUE(scenario, name));
    CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, user_id INTEGER, created_at TEXT);
    """)


def now():
    return datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")


def hash_pw(pw, salt=None):
    salt = salt or secrets.token_hex(8)
    return salt + "$" + hashlib.pbkdf2_hmac("sha256", pw.encode(), salt.encode(), 100_000).hex()


def current_user(authorization: str = Header(None), token: str = Query(None)):
    tok = token or (authorization or "").removeprefix("Bearer ")
    with db() as con:
        u = con.execute("SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token=? AND u.active=1",
                        (tok,)).fetchone()
    if not u:
        raise HTTPException(401, "Please sign in again")
    return dict(u)


def write_all(con, data, scenario_of):
    """Insert/replace records. scenario_of(col, record) -> scenario id."""
    for col in COLS:
        for r in data.get(col, []):
            con.execute("INSERT OR REPLACE INTO docs VALUES(?,?,?,?)", (col, r["id"], scenario_of(col, r), json.dumps(r)))


def seed_scenario_of(data):
    vs = {v["id"]: v["scenario"] for v in data.get("vehicles", [])}
    return lambda col, r: r["scenario"] if col in ("vehicles", "settings") else vs.get(r.get("vehicleId"), "")


# ---------------- setup / auth ----------------
@app.get("/api/status")
def status():
    with db() as con:
        return {"seeded": bool(con.execute("SELECT 1 FROM users").fetchone()), "demoPassword": DEMO_PASSWORD}


@app.post("/api/seed")
async def seed(req: Request):
    """First start only: the web app sends its demo data + demo users. Ignored once data exists."""
    body = await req.json()
    with db() as con:
        if con.execute("SELECT 1 FROM users").fetchone():
            return {"ok": False, "reason": "already seeded"}
        for scenario, users in body["users"].items():
            for u in users:
                con.execute("INSERT INTO users(scenario,name,role,password) VALUES(?,?,?,?)",
                            (scenario, u["name"], u["role"], hash_pw(DEMO_PASSWORD)))
        write_all(con, body["data"], seed_scenario_of(body["data"]))
    return {"ok": True}


@app.get("/api/accounts/{scenario}")
def accounts(scenario: str):
    """Names + roles for the sign-in screen (no passwords)."""
    with db() as con:
        return [dict(r) for r in con.execute("SELECT name, role FROM users WHERE scenario=? AND active=1 ORDER BY id", (scenario,))]


@app.post("/api/login")
async def login(req: Request):
    b = await req.json()
    with db() as con:
        u = con.execute("SELECT * FROM users WHERE scenario=? AND name=? AND active=1", (b["scenario"], b["name"])).fetchone()
        if not u or hash_pw(b.get("password", ""), u["password"].split("$")[0]) != u["password"]:
            raise HTTPException(401, "Wrong name or password")
        tok = secrets.token_urlsafe(32)
        con.execute("INSERT INTO sessions VALUES(?,?,?)", (tok, u["id"], now()))
    return {"token": tok, "scenario": u["scenario"], "user": {"name": u["name"], "role": u["role"]}}


@app.post("/api/logout")
def logout(u=Depends(current_user), authorization: str = Header(None)):
    with db() as con:
        con.execute("DELETE FROM sessions WHERE token=?", ((authorization or "").removeprefix("Bearer "),))
    return {"ok": True}


# ---------------- data ----------------
@app.get("/api/state")
def state(u=Depends(current_user)):
    """All records of the user's business only."""
    out = {}
    with db() as con:
        for col in COLS:
            out[col] = [json.loads(r["data"]) for r in
                        con.execute("SELECT data FROM docs WHERE col=? AND scenario=? ORDER BY rowid", (col, u["scenario"]))]
    return out


@app.post("/api/commit")
async def commit(req: Request, u=Depends(current_user)):
    """Save records changed by one user action. Events are append-only and sealed by the server."""
    body = await req.json()
    sc = u["scenario"]
    with db() as con:
        own = {r["id"] for r in con.execute("SELECT id FROM docs WHERE col='vehicles' AND scenario=?", (sc,))}
        for v in body.get("vehicles", []):
            exists = con.execute("SELECT scenario FROM docs WHERE col='vehicles' AND id=?", (v["id"],)).fetchone()
            if exists and exists["scenario"] != sc:
                raise HTTPException(403, "Vehicle belongs to another business")
            # Service station: advisors and drivers open new service visits; elsewhere only managers add vehicles
            if not exists and u["role"] not in MANAGERS and sc != "service":
                raise HTTPException(403, "Only managers can add vehicles")
            v["scenario"] = sc
            own.add(v["id"])
        for d in body.get("damages", []):
            if u["role"] not in MANAGERS and con.execute("SELECT 1 FROM docs WHERE col='damages' AND id=?", (d["id"],)).fetchone():
                raise HTTPException(403, "Only managers can change a damage record")
        for st in body.get("settings", []):
            if u["role"] != "Super Admin":
                raise HTTPException(403, "Only the Super Admin can change settings")
            st["scenario"] = sc
        for col in ("events", "bookings", "expenses", "damages"):
            for r in body.get(col, []):
                if r.get("vehicleId") not in own:
                    raise HTTPException(403, "Vehicle belongs to another business")
        for e in body.get("events", []):
            if con.execute("SELECT 1 FROM docs WHERE col='events' AND id=?", (e["id"],)).fetchone():
                raise HTTPException(409, "Timeline entries cannot be edited")
            e.update(by=u["name"], at=e.get("at") or now())
            e.pop("seal", None)
            e["seal"] = hashlib.sha256(json.dumps(e, sort_keys=True).encode()).hexdigest()[:8].upper()
        write_all(con, body, lambda col, r: sc)
    return {"ok": True, "events": body.get("events", [])}


@app.post("/api/reset")
async def reset(req: Request, u=Depends(current_user)):
    """Restore demo data for the user's business (managers/owners only)."""
    if u["role"] not in MANAGERS:
        raise HTTPException(403, "Only managers can reset demo data")
    data = await req.json()
    sc = u["scenario"]
    data = {c: [r for r in data.get(c, []) if seed_scenario_of(data)(c, r) == sc] for c in COLS}
    with db() as con:
        con.execute("DELETE FROM docs WHERE scenario=?", (sc,))
        write_all(con, data, lambda c, r: sc)
    return {"ok": True}


# ---------------- AI + media ----------------
def nice(s):
    return str(s or "").replace("_", " ").capitalize()


@app.post("/api/ai/detect")
async def detect(req: Request, u=Depends(current_user)):
    """multipart: optional 'video' + one image per angle (field name = angle) + 'vehicle' (JSON)."""
    form = await req.form()
    stamp = f"{datetime.now():%Y%m%d_%H%M%S}_{secrets.token_hex(3)}"
    saved = {}
    for key, f in form.multi_items():
        if isinstance(f, UploadFile) or hasattr(f, "filename"):
            name = f"{stamp}_{len(saved)}{Path(f.filename or '').suffix.lower() or '.bin'}"
            with open(MEDIA / name, "wb") as out:
                shutil.copyfileobj(f.file, out)
            saved[key] = name
    findings = []
    video = saved.pop("video", None)
    if form.get("skip_ai"):  # pickup handover: only store the evidence
        return {"simulated": adapter.SIMULATED, "video": video, "photos": saved, "findings": []}
    if video:
        try:
            raw = adapter.analyze_video(str(MEDIA / video))
        except Exception as e:
            raise HTTPException(422, f"AI could not process the video: {e}")
        for n, d in enumerate(raw.get("damages", []) if isinstance(raw, dict) else raw or []):
            frame = None
            if d.get("frame_path") and os.path.exists(d["frame_path"]):
                frame = f"{stamp}_frame{n}{Path(d['frame_path']).suffix or '.jpg'}"
                shutil.copy(d["frame_path"], MEDIA / frame)
            findings.append({"angle": "Walk-around video", "part": nice(d["part"]), "type": nice(d["type"]),
                             "severity": nice(d.get("severity", "unknown")), "confidence": d.get("confidence") or 0,
                             "timestamp": d.get("timestamp_sec"), "frame": frame, "x": 50, "y": 50})
    elif adapter.SIMULATED:
        # Demo without a video: one simulated finding on a photo so accept / reject can be shown
        vehicle = json.loads(form.get("vehicle") or "{}")
        angles = json.loads(form.get("angles") or "[]")
        angle = next((a for a in angles if "corner" in a or "side" in a), angles[0] if angles else "Front")
        findings.append({"angle": angle, "part": "Left side panel" if vehicle.get("category") == "Motorcycle" else "Front bumper",
                         "type": "Scratch", "severity": "Minor", "confidence": 0.82, "x": 62, "y": 58})
    return {"simulated": adapter.SIMULATED, "video": video, "photos": saved, "findings": findings}


@app.get("/api/media/{name}")
def media(name: str, u=Depends(current_user)):
    path = MEDIA / Path(name).name
    if not path.exists():
        raise HTTPException(404, "File not found")
    return FileResponse(path)


# Built web app (npm run build) is served from the same server in production
DIST = BASE.parent / "dist"
if DIST.exists():
    app.mount("/", StaticFiles(directory=DIST, html=True), name="web")

    @app.exception_handler(404)
    async def spa(req, exc):  # React routes like /dashboard -> index.html
        if req.url.path.startswith("/api"):
            from fastapi.responses import JSONResponse
            return JSONResponse({"detail": getattr(exc, "detail", "Not found")}, 404)
        return FileResponse(DIST / "index.html")
