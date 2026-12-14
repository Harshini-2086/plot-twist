import json
import os
import time
import uuid
from contextlib import contextmanager
from datetime import datetime, timezone
from typing import Literal

import jwt
from fastapi import Depends, FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse
from pydantic import BaseModel, Field
from sqlalchemy import Boolean, Column, Float, Integer, String, Text, create_engine, text
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from .case import CLUES, HINTS, MOTIVES, QUESTIONS, SUSPECTS, TIMELINE

DEMO = os.getenv("DEMO_MODE", "true").lower() == "true"
DB_URL = os.getenv("DATABASE_URL", "sqlite:///./plot_twist_demo.db")
engine = create_engine(DB_URL, connect_args={"check_same_thread": False} if DB_URL.startswith("sqlite") else {}, pool_pre_ping=True)
SessionLocal = sessionmaker(engine, expire_on_commit=False)

class Base(DeclarativeBase):
    pass

class GameSession(Base):
    __tablename__ = "game_sessions"
    id = Column(String, primary_key=True)
    owner_id = Column(String, nullable=False, index=True)
    mode = Column(String, nullable=False)
    created_at = Column(Float, nullable=False)
    last_seen = Column(Float, nullable=False)
    active_seconds = Column(Integer, default=0, nullable=False)
    twist = Column(Boolean, default=False, nullable=False)
    discoveries = Column(Text, default="[]", nullable=False)
    interviews = Column(Text, default="[]", nullable=False)
    board = Column(Text, default='{"positions":{},"notes":[],"connections":[]}', nullable=False)
    hints_used = Column(Integer, default=0, nullable=False)
    accusation = Column(Text, nullable=True)

Base.metadata.create_all(engine)
if not DEMO:
    with engine.connect() as connection:
        row = connection.execute(text("select public_content, solution_content from private.case_content where case_id = :id"), {"id":"vanished-laureate"}).first()
        if row is None:
            raise RuntimeError("Seed the private case before starting the production API: python seed.py")
        public = row.public_content if isinstance(row.public_content, dict) else json.loads(row.public_content)
        solution = row.solution_content if isinstance(row.solution_content, dict) else json.loads(row.solution_content)
        SUSPECTS, MOTIVES = public["suspects"], public["motives"]
        CLUES, QUESTIONS, HINTS, TIMELINE = (solution[key] for key in ("clues", "questions", "hints", "timeline"))

app = FastAPI(title="Plot Twist API", version="1.0")
app.add_middleware(CORSMiddleware, allow_origins=[s.strip() for s in os.getenv("CORS_ORIGINS", "http://localhost:3000").split(",") if s.strip()], allow_credentials=True, allow_methods=["GET", "POST", "PUT"], allow_headers=["Authorization", "Content-Type", "X-Demo-Player"])

def owner(authorization: str | None = Header(default=None), x_demo_player: str | None = Header(default=None)) -> str:
    if DEMO:
        try:
            return "demo:" + str(uuid.UUID(x_demo_player or ""))
        except ValueError:
            raise HTTPException(401, "A valid X-Demo-Player UUID is required")
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(401, "Bearer token required")
    url = os.getenv("SUPABASE_URL", "").rstrip("/")
    if not url:
        raise HTTPException(503, "Supabase auth is not configured")
    try:
        token = authorization.removeprefix("Bearer ")
        key = jwt.PyJWKClient(url + "/auth/v1/.well-known/jwks.json").get_signing_key_from_jwt(token)
        payload = jwt.decode(token, key.key, algorithms=["RS256", "ES256"], audience=os.getenv("SUPABASE_JWT_AUDIENCE", "authenticated"), issuer=url + "/auth/v1")
        return str(uuid.UUID(payload["sub"]))
    except Exception:
        raise HTTPException(401, "Invalid access token")

@contextmanager
def db():
    with SessionLocal() as session:
        yield session

def get_game(db: Session, session_id: str, user: str) -> GameSession:
    game = db.get(GameSession, session_id)
    if not game or game.owner_id != user:
        raise HTTPException(404, "Investigation not found")
    return game

def tick(game: GameSession):
    now = time.time()
    if not game.accusation:
        # Requests count only a bounded active interval; idle tabs do not drain the clock.
        game.active_seconds += max(0, min(30, int(now - game.last_seen)))
    game.last_seen = now
    found = set(json.loads(game.discoveries))
    if not game.twist and ((game.mode == "timed" and game.active_seconds >= 600) or (game.mode == "untimed" and len(found) >= 4)):
        game.twist = True

def public_clue(clue):
    return {k: clue[k] for k in ("id", "title", "place", "summary", "detail", "icon")}

def serialize(game: GameSession):
    found = json.loads(game.discoveries)
    return {"id":game.id,"mode":game.mode,"active_seconds":game.active_seconds,"remaining_seconds":max(0, 1200-game.active_seconds) if game.mode == "timed" else None,"overtime":game.mode == "timed" and game.active_seconds >= 1200,"twist":game.twist,"discoveries":[public_clue(c) for c in CLUES if c["id"] in found],"discovery_ids":found,"interviews":json.loads(game.interviews),"board":json.loads(game.board),"hints_used":game.hints_used,"finished":bool(game.accusation),"result":json.loads(game.accusation) if game.accusation else None,"suspects":SUSPECTS,"motives":MOTIVES}

class StartBody(BaseModel):
    mode: Literal["timed", "untimed"] = "timed"

class InspectBody(BaseModel):
    clue_id: str

class InterviewBody(BaseModel):
    suspect_id: str
    question_id: str

class BoardBody(BaseModel):
    positions: dict[str, tuple[float, float]] = Field(default_factory=dict)
    notes: list[dict] = Field(default_factory=list)
    connections: list[dict] = Field(default_factory=list)

class AccuseBody(BaseModel):
    suspect_id: str
    motive_id: str
    evidence_ids: list[str] = Field(default_factory=list)

@app.get("/", include_in_schema=False)
def home():
    return RedirectResponse(os.getenv("FRONTEND_URL", "http://localhost:3000"))

@app.get("/health")
def health():
    return {"ok": True, "demo": DEMO}

@app.get("/cases")
def cases(user: str = Depends(owner)):
    return [{"id":"vanished-laureate","title":"The Vanished Laureate","brief":"The university hackathon trophy disappeared 30 minutes before the award ceremony. Four people had access. One moved it without opening the front lock.","clue_count":9,"suspect_count":4}]

@app.post("/sessions")
def start(body: StartBody, user: str = Depends(owner)):
    now = time.time()
    game = GameSession(id=str(uuid.uuid4()), owner_id=user, mode=body.mode, created_at=now, last_seen=now)
    with db() as session:
        session.add(game)
        session.commit()
    return serialize(game)

@app.get("/sessions/{session_id}")
def status(session_id: str, user: str = Depends(owner)):
    with db() as session:
        game = get_game(session, session_id, user)
        tick(game)
        session.commit()
        return serialize(game)

@app.post("/sessions/{session_id}/inspect")
def inspect(session_id: str, body: InspectBody, user: str = Depends(owner)):
    with db() as session:
        game = get_game(session, session_id, user)
        tick(game)
        clue = next((c for c in CLUES if c["id"] == body.clue_id), None)
        if not clue or (clue["id"] == "camera" and not game.twist):
            raise HTTPException(403, "Evidence is not available yet")
        found = json.loads(game.discoveries)
        if clue["id"] not in found:
            found.append(clue["id"])
            game.discoveries = json.dumps(found)
        tick(game)
        session.commit()
        return {"clue":public_clue(clue),"session":serialize(game)}

@app.get("/sessions/{session_id}/suspects/{suspect_id}/questions")
def questions(session_id: str, suspect_id: str, user: str = Depends(owner)):
    with db() as session:
        game = get_game(session, session_id, user)
        tick(game)
        if suspect_id not in QUESTIONS:
            raise HTTPException(404, "Suspect not found")
        found = set(json.loads(game.discoveries))
        asked = set(json.loads(game.interviews))
        session.commit()
        return [{"id":q["id"],"text":q["text"],"new":bool(q.get("requires") and f"{suspect_id}:{q['id']}" not in asked),"asked":f"{suspect_id}:{q['id']}" in asked} for q in QUESTIONS[suspect_id] if not q.get("requires") or q["requires"] in found]

@app.post("/sessions/{session_id}/interview")
def interview(session_id: str, body: InterviewBody, user: str = Depends(owner)):
    with db() as session:
        game = get_game(session, session_id, user)
        tick(game)
        q = next((q for q in QUESTIONS.get(body.suspect_id, []) if q["id"] == body.question_id), None)
        if not q or (q.get("requires") and q["requires"] not in json.loads(game.discoveries)):
            raise HTTPException(403, "Question is locked")
        asked = json.loads(game.interviews)
        key = f"{body.suspect_id}:{q['id']}"
        if key not in asked:
            asked.append(key)
            game.interviews = json.dumps(asked)
        session.commit()
        return {"answer":q["answer"],"contradiction":q.get("contradiction"),"session":serialize(game)}

@app.put("/sessions/{session_id}/board")
def save_board(session_id: str, body: BoardBody, user: str = Depends(owner)):
    with db() as session:
        game = get_game(session, session_id, user)
        tick(game)
        known = set(json.loads(game.discoveries))
        if not set(body.positions).issubset(known) or any(c.get("from") not in known or c.get("to") not in known for c in body.connections):
            raise HTTPException(403, "Board references undiscovered evidence")
        game.board = body.model_dump_json()
        session.commit()
        return serialize(game)

@app.post("/sessions/{session_id}/hint")
def hint(session_id: str, user: str = Depends(owner)):
    with db() as session:
        game = get_game(session, session_id, user)
        tick(game)
        if game.accusation:
            raise HTTPException(409, "Investigation already finished")
        if game.hints_used >= len(HINTS):
            raise HTTPException(409, "All hints used")
        game.hints_used += 1
        session.commit()
        return {"hint":HINTS[game.hints_used-1],"session":serialize(game)}

@app.post("/sessions/{session_id}/accuse")
def accuse(session_id: str, body: AccuseBody, user: str = Depends(owner)):
    with db() as session:
        game = get_game(session, session_id, user)
        tick(game)
        if game.accusation:
            raise HTTPException(409, "Accusation already submitted")
        known = set(json.loads(game.discoveries))
        if body.suspect_id not in {s["id"] for s in SUSPECTS} or body.motive_id not in {m["id"] for m in MOTIVES} or not set(body.evidence_ids).issubset(known):
            raise HTTPException(422, "Invalid accusation")
        proof = {"hatch", "alarm", "case", "contract", "camera"}
        score = 40 * (body.suspect_id == "mara") + 20 * (body.motive_id == "ownership") + min(40, 10 * len(set(body.evidence_ids) & proof)) - 5 * game.hints_used
        result = {"correct":body.suspect_id == "mara","score":max(0,score),"score_breakdown":{"culprit":40 * (body.suspect_id == "mara"),"motive":20 * (body.motive_id == "ownership"),"evidence":min(40,10 * len(set(body.evidence_ids) & proof)),"hint_penalty":-5 * game.hints_used},"selected":body.model_dump()}
        game.accusation = json.dumps(result)
        session.commit()
        return {"result":result,"session":serialize(game)}

@app.get("/sessions/{session_id}/reveal")
def reveal(session_id: str, user: str = Depends(owner)):
    with db() as session:
        game = get_game(session, session_id, user)
        if not game.accusation:
            raise HTTPException(403, "Submit an accusation first")
        return {"culprit":"Mara Voss","motive":"She wanted to delay the awards until the dean saw a contract transferring student projects to the sponsor.","timeline":TIMELINE,"explanations":["Theo's argument was real, but his continuous stream clears him.","Priya returned the borrowed key at 18:20; the front lock was untouched.","Elias made the older narrow mark during a legitimate 18:15 repair.","The fresh broad scuff, PIN reset, exact 4.1 kg increase, and camera cache trace Mara's route."]}
