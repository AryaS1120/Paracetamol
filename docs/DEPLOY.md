# Deploying Paracetamol (Vercel + Render + Supabase)

This guide covers deploying the **FastAPI safety backend on Render** and the **React + Vite frontend on Vercel**, connected to your **Supabase** project.

> **Security rule:** Never place `GEMINI_API_KEY`, a Supabase `service_role` / secret key, or any database password in `frontend/` code or in any `VITE_*` environment variable. Everything prefixed with `VITE_` is embedded into the public browser bundle.

---

## 1. Environment Variables Reference

### Frontend (Vercel → Project Settings → Environment Variables)

| Variable | Required | Secret? | Example / Value | Purpose |
| --- | --- | --- | --- | --- |
| `VITE_API_BASE_URL` | **Yes** (prod) | No | `https://paracetamol-api.onrender.com` | Base URL of your Render FastAPI backend (no trailing slash). Defaults to `http://localhost:8000` locally. |
| `VITE_SUPABASE_URL` | **Yes** | No | `https://your-project-ref.supabase.co` | Your Supabase project URL. |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | **Yes** | No (public anon/publishable key) | `sb_publishable_...` | Public Supabase publishable key protected by Row Level Security. Never use `service_role`. |

### Backend (Render → Web Service → Environment)

| Variable | Required | Secret? | Default | Purpose |
| --- | --- | --- | --- | --- |
| `CORS_ALLOWED_ORIGINS` | **Yes** (prod) | No | Localhost regex if unset | Comma-separated allowed frontend origins, no trailing slashes (e.g. `https://paracetamol.vercel.app,http://localhost:5173`). Wildcard `*` is ignored. |
| `CORS_ALLOW_ORIGIN_REGEX` | Optional | No | *(none when `CORS_ALLOWED_ORIGINS` is set)* | Optional regex for preview deployments, e.g. `^https://paracetamol-[a-z0-9-]+\.vercel\.app$`. |
| `GEMINI_API_KEY` | **Yes** (for AI features) | **Yes (Secret)** | *(none)* | Google Gemini API key used only on the server for `/scan-prescription`, `/chat`, `/chat/stream`, and `/medicine-info`. |
| `GEMINI_MODEL` | Optional | No | `gemini-3.1-flash-lite` | Gemini model ID used by the backend AI modules. |
| `SUPABASE_URL` | **Yes** (for chatbot doctor search) | No | *(none)* | Supabase project URL for `search_approved_doctors` RPC. |
| `SUPABASE_PUBLISHABLE_KEY` | **Yes** (for chatbot doctor search) | No | *(none)* | Supabase publishable (anon) key for `search_approved_doctors` RPC. Do **not** use `service_role`. |
| `SCAN_RATE_LIMIT_MAX` | Optional | No | `10` | Max prescription scan requests per IP per window. |
| `SCAN_RATE_LIMIT_WINDOW_SECONDS` | Optional | No | `60` | Sliding window size (seconds) for prescription scans. |
| `SCAN_GLOBAL_DAILY_LIMIT` | Optional | No | `200` | Global UTC daily cap across **all users combined** for `/scan-prescription` (`429 "We are busy, please try again tomorrow"`). |
| `CHAT_RATE_LIMIT_MAX` | Optional | No | `15` | Max landing chatbot requests per IP per short window. |
| `CHAT_RATE_LIMIT_WINDOW_SECONDS` | Optional | No | `60` | Sliding window size (seconds) for chatbot requests. |
| `CHAT_DAILY_LIMIT` | Optional | No | `50` | Max chatbot requests per IP per UTC day. |
| `CHAT_GLOBAL_DAILY_LIMIT` | Optional | No | `500` | Global UTC daily cap across **all users combined** for `/chat` and `/chat/stream` (`429 "We are busy, please try again tomorrow"`). |
| `MEDICINE_INFO_RATE_LIMIT_MAX` | Optional | No | `20` | Max `/medicine-info` requests per IP per window. |
| `MEDICINE_INFO_RATE_LIMIT_WINDOW_SECONDS` | Optional | No | `60` | Sliding window size (seconds) for `/medicine-info`. |
| `MEDICINE_INFO_GLOBAL_DAILY_LIMIT` | Optional | No | `500` | Global UTC daily cap across **all users combined** for `/medicine-info` (`429 "We are busy, please try again tomorrow"`). |
| `TRUST_PROXY_HEADERS` | Optional | No | Auto `true` on Render (`RENDER=true`), `false` locally | Enables reading `True-Client-IP` / `CF-Connecting-IP` / `X-Forwarded-For` for per-IP rate limiting behind a reverse proxy. |
| `TRUSTED_PROXY_HOPS` | Optional | No | `1` | Number of trusted reverse-proxy hops when falling back to `X-Forwarded-For` (reads from the right to resist spoofed headers). |

---

## 2. Prepare Supabase

1. Open your Supabase project → **SQL Editor** and confirm all numbered migrations have been applied in order (`001` through `009`, `010`, and `011`).
2. Confirm Row Level Security is enabled on every public table and that `006_grants.sql` + `008`–`011` ran cleanly.
3. After you deploy the frontend on Vercel (Step 4), come back to **Supabase → Authentication → URL Configuration** and set:
   - **Site URL:** `https://<your-vercel-domain>` (for local testing, `http://localhost:5173`)
   - **Redirect URLs:** add all of the following so password reset (`/auth/reset`) and email confirmation links work in both production and local development:
     - `https://<your-vercel-domain>/auth/reset`
     - `https://<your-vercel-domain>/**`
     - `http://localhost:5173/auth/reset`
4. **Password reset & built-in email rate limit:** Supabase's default built-in SMTP service has a strict low rate limit (around 2–4 auth emails per hour across the project). The app adds a 60-second cooldown on **Send reset link** and shows a plain `"Too many requests. Please try again in a few minutes."` message when Supabase rate-limits requests. Before opening the app to real users, configure a custom SMTP provider in **Supabase → Project Settings → Authentication → SMTP Settings**.

---

## 3. Deploy the Backend on Render

1. Push your repository to GitHub (confirm `backend/.env` and `frontend/.env.local` are **not** committed — both are gitignored).
2. Sign in to [Render](https://render.com) → **New +** → **Web Service** → connect your GitHub repository.
3. Configure the service settings:
   - **Name:** `paracetamol-api` (or your chosen service name)
   - **Region:** Choose the closest region (e.g. **Singapore** for India users)
   - **Branch:** `main`
   - **Root Directory:** `backend`
   - **Runtime:** `Python 3`
   - **Build Command:**
     ```bash
     pip install -r requirements.txt
     ```
   - **Start Command:**
     ```bash
     uvicorn app.main:app --host 0.0.0.0 --port $PORT --proxy-headers --forwarded-allow-ips='*'
     ```
4. Under **Advanced** → **Health Check Path**, set:
   ```text
   /health
   ```
5. Under **Environment** → **Add Environment Variable**, add:
   - `GEMINI_API_KEY` = your Google Gemini API key (mark as secret / never share publicly)
   - `GEMINI_MODEL` = `gemini-3.1-flash-lite` *(optional)*
   - `SUPABASE_URL` = `https://<your-project-ref>.supabase.co`
   - `SUPABASE_PUBLISHABLE_KEY` = `sb_publishable_...`
   - `CORS_ALLOWED_ORIGINS` = `http://localhost:5173` *(temporary — you will update this with your Vercel URL in Step 5)*
6. Click **Create Web Service** and wait for the deploy to become **Live**.
7. Verify the health endpoint in your browser or terminal:
   ```bash
   curl https://<your-render-service>.onrender.com/health
   ```
   Expected response (`HTTP 200`):
   ```json
   {"status":"ok"}
   ```

> **Note on Render Free Tier:** Free instances spin down after 15 minutes of inactivity, so the first request after idle may take ~30–50 seconds. If a safety check times out during cold start, Paracetamol shows **Grey ("We could not check this")** and never shows Green.

---

## 4. Deploy the Frontend on Vercel

1. Sign in to [Vercel](https://vercel.com) → **Add New…** → **Project** → import your GitHub repository.
2. Configure the project settings:
   - **Framework Preset:** `Vite`
   - **Root Directory:** `frontend` (click **Edit** and select `frontend`)
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
   - SPA client-side routing (`/app/*`, `/auth`, `/doctor`, `/admin`) and security headers (`Content-Security-Policy`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `Strict-Transport-Security`) are configured in `frontend/vercel.json`. If you deploy the backend on a custom domain instead of `*.onrender.com`, add that API origin to `connect-src` in `frontend/vercel.json`.
3. Under **Environment Variables**, add the 3 public variables for **Production** (and **Preview** if desired):
   - `VITE_API_BASE_URL` = `https://<your-render-service>.onrender.com` *(no trailing slash)*
   - `VITE_SUPABASE_URL` = `https://<your-project-ref>.supabase.co`
   - `VITE_SUPABASE_PUBLISHABLE_KEY` = `sb_publishable_...`
   - **Do NOT add `GEMINI_API_KEY` or any Supabase secret key in Vercel.**
4. Click **Deploy** and copy your production URL, e.g. `https://paracetamol-app.vercel.app`.

---

## 5. Connect CORS and Auth Redirects

1. Return to **Render → your backend service → Environment**:
   - Update `CORS_ALLOWED_ORIGINS` to your exact Vercel production URL (no trailing slash):
     ```text
     https://paracetamol-app.vercel.app
     ```
     If you also want local dev to talk to the Render server, separate with a comma:
     ```text
     https://paracetamol-app.vercel.app,http://localhost:5173
     ```
   - *(Optional)* If you use Vercel preview links, also add `CORS_ALLOW_ORIGIN_REGEX`:
     ```text
     ^https://paracetamol-app-[a-z0-9-]+\.vercel\.app$
     ```
   - Save changes so Render restarts with the updated CORS allowlist.
2. Return to **Supabase → Authentication → URL Configuration**:
   - Set **Site URL** to `https://paracetamol-app.vercel.app` and add `https://paracetamol-app.vercel.app/**` to **Redirect URLs**.

---

## 6. Post-Deploy Verification Checklist

1. **Backend health:** `GET https://<render-url>/health` returns `200 {"status":"ok"}`.
2. **CORS check:** Open `https://<vercel-url>/app/testing` — all evaluation test cases load from Render with **0 false greens** and no CORS errors in DevTools Console.
3. **Safety check:** Open `https://<vercel-url>/app/safety` in Guest Demo — confirms `POST /check` reaches Render and returns live status (never grey when online and healthy).
4. **No secrets in frontend bundle:** In DevTools → Sources / Network, confirm no `GEMINI_API_KEY` or `service_role` string exists anywhere in the shipped JavaScript.
5. **SPA reload & PWA:** Hard-refresh `https://<vercel-url>/app/today` and confirm it loads cleanly (no 404).
6. **Auth & Consent:** Sign up a test patient account, verify the first sign-in consent screen appears with zero pre-ticked boxes, and confirm `/app/privacy` export/delete works.
