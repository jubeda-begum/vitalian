# Lock down the database, then deploy

## Part 1: Row Level Security (do this before real users)

Right now your tables are readable by anyone who has your Supabase URL and the public anon key.
Your backend already checks who the user is, so the fix is to let ONLY the backend talk to the database.

1. Supabase -> Project Settings -> API. Copy the **service_role** key (newer projects call it the **secret** key).
2. Add it to the backend `.env`:  `SUPABASE_SERVICE_KEY=...`  (never put it in the frontend or on GitHub).
3. Restart the backend and check the app still works (log in, create a habit, mark it complete).
4. Only then run this in the Supabase SQL Editor:

```sql
alter table users         enable row level security;
alter table habits        enable row level security;
alter table habit_logs    enable row level security;
alter table moods         enable row level security;
alter table notifications enable row level security;
```

With RLS on and no policies, the public anon key can read nothing, while the service key still works.
If the app breaks afterwards, the service key is wrong or missing: fix `.env`, or turn RLS back off with `disable row level security`.

## Part 2: Deploy

**Backend** (Render, Railway or similar)
- Root folder: the one with `server.js`. Build: `npm install`. Start: `npm start` (or `node server.js`).
- Add the environment variables from `.env.example` in the host's dashboard (not a committed file):
  `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`, `JWT_SECRET`, `GEMINI_API_KEY`, `FRONTEND_URL` (set after the frontend is live).
- Note the public address it gives you, for example `https://your-api.onrender.com`.

**Frontend** (Vercel, Netlify or similar)
- Build: `npm run build`. Output folder: `dist`.
- Add the variable `VITE_BACKEND_URL` = your backend address (no trailing slash).
- Single-page app routing: add a rewrite of all paths to `/index.html` (Vercel and Netlify have a one-line setting for this).

**Then:** go back to the backend host and set `FRONTEND_URL` to the frontend address, and redeploy the backend.

## Checklist
- [ ] `.env` is in `.gitignore` and was never pushed to GitHub (if it was, rotate every key in it)
- [ ] A spending/usage limit is set for your AI key
- [ ] A strong, random `JWT_SECRET`
