"""Reproducibly seed the authored case into the private Supabase schema."""
import json
import os
from sqlalchemy import create_engine, text
from dotenv import load_dotenv
load_dotenv()
from app.case import CLUES, HINTS, MOTIVES, QUESTIONS, SUSPECTS, TIMELINE

if os.getenv("DEMO_MODE", "true").lower() == "true":
    print("Demo case content is bundled in app.case; no private Postgres seed needed.")
else:
    engine = create_engine(os.environ["DATABASE_URL"])
    public = {"title":"The Vanished Laureate","suspects":SUSPECTS,"motives":MOTIVES}
    solution = {"clues":CLUES,"questions":QUESTIONS,"hints":HINTS,"timeline":TIMELINE,"culprit":"mara","motive":"ownership"}
    with engine.begin() as conn:
        conn.execute(text("insert into private.case_content(case_id,public_content,solution_content) values (:id,cast(:public as jsonb),cast(:solution as jsonb)) on conflict(case_id) do update set public_content=excluded.public_content, solution_content=excluded.solution_content, seeded_at=now()"),{"id":"vanished-laureate","public":json.dumps(public),"solution":json.dumps(solution)})
    print("Seeded vanished-laureate into private.case_content")
