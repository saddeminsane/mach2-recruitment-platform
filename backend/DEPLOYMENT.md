# Deployment Guide — Mach2 Recruitment & IT Platform

This guide walks through putting the project online instead of only running on `localhost`. It's written so you can follow it yourself after your local demo is confirmed working — deployment isn't required to defend your PFE, but it's a strong addition if you have time, and this doc alone is legitimate to reference in your report even if you don't finish it ("deployment steps documented, execution pending" is a normal thing to write).

---

## Overview

You need to host 3 things:
1. **A MySQL database** (currently only on your own machine)
2. **The Node/Express backend** (currently only on `localhost:5000`)
3. **The static frontend** (currently just opened as local files)

Recommended free-tier stack for a student project:

| Piece | Suggested host | Why |
|---|---|---|
| Database | [Railway](https://railway.app) or [Aiven](https://aiven.io) (MySQL free tier) | Free tier available, gives you a public host/port/credentials |
| Backend | [Render](https://render.com) (free Web Service) | Free tier, deploys straight from a GitHub repo, supports Node |
| Frontend | [Netlify](https://netlify.com), [Vercel](https://vercel.com), or GitHub Pages | Free static hosting, drag-and-drop or GitHub-connected |

---

## Step 1 — Push your code to GitHub

If you haven't already:
```bash
cd mach2-backend
git init
git add .
git commit -m "Initial commit"
```
Create a repo on GitHub, then:
```bash
git remote add origin https://github.com/<your-username>/mach2-backend.git
git branch -M main
git push -u origin main
```
Repeat for `mach2-site` (or put both in one repo under `/backend` and `/frontend` subfolders — either works, one repo is simpler for a PFE submission).

---

## Step 2 — Create a hosted MySQL database

1. Sign up for Railway or Aiven (both have a free tier suitable for a student project)
2. Create a new MySQL database
3. Copy the connection details it gives you: host, port, username, password, database name
4. You'll paste these into your backend's environment variables in Step 3

---

## Step 3 — Deploy the backend (Render example)

1. Sign up at render.com, connect your GitHub account
2. New → Web Service → select your `mach2-backend` repo
3. Settings:
   - **Build command:** `npm install`
   - **Start command:** `npm start`
4. Add environment variables (Render's dashboard has an "Environment" tab) — use the values from Step 2 plus your own:
   ```
   NODE_ENV=production
   DB_HOST=<from Railway/Aiven>
   DB_PORT=<from Railway/Aiven>
   DB_NAME=<from Railway/Aiven>
   DB_USER=<from Railway/Aiven>
   DB_PASSWORD=<from Railway/Aiven>
   JWT_SECRET=<generate a long random string — do NOT reuse the sandbox test one>
   JWT_EXPIRES_IN=7d
   CLIENT_ORIGIN=<your deployed frontend URL, added after Step 4>
   PORT=10000
   ```
   (Render assigns its own PORT via env var automatically in most cases — check their docs; `process.env.PORT` in `server.js` already handles this correctly.)
5. Deploy. Render will run `npm install` then `npm start`.
6. **Run your migrations against the live database** — Render's dashboard has a "Shell" tab for one-off commands:
   ```bash
   npm run db:migrate
   npm run db:seed
   ```
7. Visit `https://<your-app>.onrender.com/api/health` — you should see `{"status":"ok","database":"connected"}`

---

## Step 4 — Deploy the frontend

1. In `mach2-site/js/script.js` and `js/hr.js`, change:
   ```js
   const API_BASE = 'http://localhost:5000/api';
   ```
   to your deployed backend URL:
   ```js
   const API_BASE = 'https://<your-app>.onrender.com/api';
   ```
2. Push that change, then deploy `mach2-site` to Netlify/Vercel:
   - Netlify: drag-and-drop the folder onto their dashboard, or connect the GitHub repo
   - Vercel: `vercel` CLI, or connect via their dashboard
3. Once deployed, copy your frontend's URL (e.g. `https://mach2-site.netlify.app`)
4. Go back to Render's environment variables and set `CLIENT_ORIGIN` to that exact URL, then redeploy the backend so CORS allows it

---

## Step 5 — Final checks

- Visit your deployed frontend, try logging in with the demo accounts
- Check the browser console (F12) for any CORS or 404 errors — usually means `API_BASE` or `CLIENT_ORIGIN` doesn't match exactly (http vs https, trailing slash, etc.)
- File uploads (`uploads/` folder) — **important limitation:** most free hosts like Render use ephemeral storage, meaning uploaded CVs may be wiped on redeploy/restart. For a real production system you'd want cloud storage (e.g. Cloudinary, AWS S3). For a PFE demo this is a reasonable known limitation to mention in your report rather than solve.

---

## What NOT to worry about for your PFE

- HTTPS is handled automatically by Render/Netlify/Vercel — you don't need to configure certificates yourself
- Custom domains are not necessary — the free subdomains (`.onrender.com`, `.netlify.app`) are fine to demo and reference in a report
- Scaling/load balancing is out of scope — a PFE doesn't need to handle production traffic
