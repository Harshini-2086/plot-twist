# Plot Twist

A solo detective mystery that you play in the browser. Search for clues, question suspects and work out who took the missing trophy. This is a passion project I built to combine storytelling with full-stack development.

## Features

- An original mystery with its own suspects, clues and a twist.
- Game rules run on the server, so clues and the answer aren't sent to the browser until the player unlocks them.
- Demo mode runs locally without an account.
- Optional production mode uses Supabase sign-in and PostgreSQL.

## Tech stack

Next.js, React, Python, FastAPI, Supabase (PostgreSQL)

> **Spoiler warning:** [CASE.md](CASE.md) and the backend source contain the full solution. Play first!

## Local demo

Install the dependencies once:

```powershell
cd backend
python -m venv .venv
Copy-Item .env.example .env
.venv\Scripts\python.exe -m pip install -r requirements.txt
cd ..\frontend
Copy-Item .env.example .env.local
npm.cmd install
cd ..
```

Then run `npm.cmd run dev` from the project root. It starts the FastAPI server if needed and launches Next.js. Open http://localhost:3000 for the game. Port 8000 is the API; visiting its root redirects to the game. If the API cannot start, the command prints the backend error. The demo stores sessions in `backend/plot_twist_demo.db` and a browser-local random player ID; it is for local play, not production identity.

To run the services separately, start `.venv\Scripts\python.exe -m uvicorn app.main:app --reload --env-file .env` from `backend`, then `npm.cmd run dev:frontend` from `frontend`.

## Supabase production setup

1. Create a Supabase project with an asymmetric JWT signing key and enable email/password authentication.
2. Apply `supabase/migrations/001_initial.sql` with `supabase db push` or the SQL editor.
3. In `backend/.env`, set `DEMO_MODE=false`, `DATABASE_URL` to the project's direct Postgres connection using a trusted backend role, `SUPABASE_URL`, `SUPABASE_JWT_AUDIENCE=authenticated`, and `CORS_ORIGINS` to the frontend origin. Keep database credentials on the server.
4. Run `python seed.py` from `backend` to store the authored case in the private schema.
5. In `frontend/.env.local`, set `NEXT_PUBLIC_DEMO_MODE=false`, `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SUPABASE_URL`, and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. These public values are safe for the browser; never put a service role credential here.

The browser reads and writes game progress through FastAPI. The migration allows authenticated users to subscribe to their own session rows through Supabase Realtime; the current solo UI polls the API every 10 seconds. The API verifies JWTs and owner IDs. Unrevealed clue text and the answer key are served only by gated API routes.

## Checks

```powershell
cd backend
.venv\Scripts\pytest -q
cd ..\frontend
npm.cmd run lint
npm.cmd run build
```
