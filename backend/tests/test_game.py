import os
import uuid

os.environ["DEMO_MODE"] = "true"
os.environ["DATABASE_URL"] = "sqlite:///./test_plot_twist.db"

from fastapi.testclient import TestClient
from app.main import app, SessionLocal, GameSession

client = TestClient(app)

def test_api_root_points_to_game():
    response = client.get("/", follow_redirects=False)
    assert response.status_code == 307
    assert response.headers["location"] == "http://localhost:3000"

def player():
    return {"X-Demo-Player":str(uuid.uuid4())}

def start(headers,mode="untimed"):
    r=client.post("/sessions",headers=headers,json={"mode":mode})
    assert r.status_code==200
    return r.json()["id"]

def inspect(sid,headers,*ids):
    for cid in ids:
        assert client.post(f"/sessions/{sid}/inspect",headers=headers,json={"clue_id":cid}).status_code==200

def test_authorization_and_hidden_solution():
    a,b=player(),player()
    sid=start(a)
    assert client.get(f"/sessions/{sid}",headers=b).status_code==404
    assert client.get(f"/sessions/{sid}/reveal",headers=a).status_code==403
    data=client.get(f"/sessions/{sid}",headers=a).json()
    assert "culprit" not in str(data)
    assert "camera" not in data["discovery_ids"]
    assert "Recovered camera cache" not in str(data)

def test_locked_evidence_and_dialogue_then_twist_persists():
    h=player(); sid=start(h)
    assert client.post(f"/sessions/{sid}/inspect",headers=h,json={"clue_id":"camera"}).status_code==403
    assert client.post(f"/sessions/{sid}/interview",headers=h,json={"suspect_id":"mara","question_id":"pin"}).status_code==403
    inspect(sid,h,"plinth","hatch","alarm","case")
    assert client.get(f"/sessions/{sid}",headers=h).json()["twist"] is True
    assert client.post(f"/sessions/{sid}/inspect",headers=h,json={"clue_id":"camera"}).status_code==200
    assert client.post(f"/sessions/{sid}/interview",headers=h,json={"suspect_id":"mara","question_id":"pin"}).status_code==200
    assert client.get(f"/sessions/{sid}",headers=h).json()["twist"] is True

def test_timed_twist_and_accusation_scores():
    h=player(); sid=start(h,"timed")
    with SessionLocal() as db:
        g=db.get(GameSession,sid);g.active_seconds=600;db.commit()
    assert client.get(f"/sessions/{sid}",headers=h).json()["twist"] is True
    inspect(sid,h,"hatch","alarm","case","contract","camera")
    r=client.post(f"/sessions/{sid}/accuse",headers=h,json={"suspect_id":"mara","motive_id":"ownership","evidence_ids":["hatch","alarm","case","camera"]})
    assert r.status_code==200
    assert r.json()["result"]["score"]==100
    assert client.get(f"/sessions/{sid}/reveal",headers=h).status_code==200
    h=player();sid=start(h)
    r=client.post(f"/sessions/{sid}/accuse",headers=h,json={"suspect_id":"theo","motive_id":"win","evidence_ids":[]})
    assert r.json()["result"]["score"]==0
    assert r.json()["result"]["correct"] is False
