# Backend Setup

This directory contains the Express API for Healthy Habits Tracker.  It
uses Supabase for storage by default, but there is a quick in‑memory mock
for local development or when you don't have network access.

## Environment variables

Create a `.env` file (already exists in repo) with:

```
PORT=5000
SUPABASE_URL=https://<your-project>.supabase.co
SUPABASE_ANON_KEY=<your-public-key>
JWT_SECRET=<some-secret>
```

### Optional: use fake database

If you are offline or Supabase is unreachable you can tell the server to
use a small in‑memory data store by setting:

```
USE_FAKE_DB=true
```

With `USE_FAKE_DB=true` the `userModel` exports will no longer call
Supabase; all `register`/`login`/`profile` operations will work locally.
This is handy for debugging the UI when the real database is not available.

> **Note:** the fake database is reset every time the server restarts.

## Running the server

```bash
cd Backend
npm install
npm run dev        # starts nodemon on port 5000
```

If you encounter `EADDRINUSE` errors, either stop the process using port
5000, or change `PORT` in `.env`.

## Common issues

* `TypeError: fetch failed` – indicates the server cannot reach Supabase
  (network issue).  Either fix connectivity or set `USE_FAKE_DB=true`.
* `Invalid credentials` – wrong email/password, or user not registered yet.

Your React frontend expects the backend at `http://localhost:5000` and
relies on the JSON responses shown in the controllers.

## AI features

All AI calls happen on the server, so the API key never reaches the browser.

1. Add `GEMINI_API_KEY` (free) or `ANTHROPIC_API_KEY` (paid) to `.env` (see `.env.example`) and restart the server.
2. No new npm packages are needed (it uses Node's built-in `fetch`, Node 18+).

| Route | What it does |
| --- | --- |
| `GET  /api/ai/status` | `{ enabled }`, whether an API key is configured |
| `GET  /api/ai/insights` | Weekly review for the dashboard (cached 15 min per user; `?refresh=1` to force) |
| `POST /api/ai/coach` | Chat with a coach that sees your habit, streak and mood summary. Body: `{ message, history }` |
| `POST /api/ai/suggest-habits` | Habit ideas for a goal. Body: `{ goal }` |
| `POST /api/ai/quick-log` | Turns "ran 3km and drank water" into proposed log entries. **Parse only**, nothing is saved until the user confirms in the UI |

How it works: `services/aiContext.js` summarises the user's data (rates, streaks, mood trend)
instead of sending raw rows, `services/aiService.js` calls the API, and
`middleware/aiRateLimit.js` caps usage per user because every call costs money.
