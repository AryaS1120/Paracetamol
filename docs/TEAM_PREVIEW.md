# Paracetamol Team Preview Guide (Windows PowerShell)

Use this guide to let teammates try Paracetamol directly from your laptop over **same Wi-Fi (LAN)** or a **Cloudflare quick tunnel**. Because Vite proxies `/api/*` to FastAPI (`http://127.0.0.1:8000`), teammates only need **one address**.

> **Important safety & privacy warning:** Use **only made-up sample data** during team previews. Never enter real patient names, real phone numbers, real prescriptions, or real medical records.

---

## Before You Start (Optional Rate-Limit Tuning)

Behind the local Vite proxy (`127.0.0.1`), FastAPI automatically reads each teammate's real client IP from `X-Forwarded-For` / `CF-Connecting-IP` so teammates are not counted as one person.

If a larger team is testing AI chat or prescription scan together, you can raise per-IP and daily limits in `backend/.env` (never commit `.env`):

```env
ALLOWED_ORIGINS=http://192.168.1.25:5173,https://your-name.trycloudflare.com
CHAT_RATE_LIMIT_MAX=30
CHAT_DAILY_LIMIT=150
CHAT_GLOBAL_DAILY_LIMIT=1000
SCAN_RATE_LIMIT_MAX=20
SCAN_GLOBAL_DAILY_LIMIT=400
```

Leave `VITE_API_BASE_URL` unset in `frontend/.env.local` during local dev so the frontend automatically uses `/api`.

---

## Option A: Share on the Same Wi-Fi (LAN)

### 1. Find your laptop's Wi-Fi IPv4 address

```powershell
Get-NetIPAddress -AddressFamily IPv4 -InterfaceAlias "Wi-Fi" | Select-Object InterfaceAlias, IPAddress
```

*(If you are on Ethernet, replace `"Wi-Fi"` with `"Ethernet"` or run `ipconfig` and look for `IPv4 Address`, e.g. `192.168.1.25`.)*

### 2. Start the backend (Terminal 1)

```powershell
cd c:\Users\daksh\Downloads\Paracetamol\backend
.\.venv\Scripts\uvicorn.exe app.main:app --host 127.0.0.1 --port 8000
```

### 3. Start the frontend (Terminal 2)

```powershell
cd c:\Users\daksh\Downloads\Paracetamol\frontend
npm.cmd run dev
```

*(Vite is configured with `host: true`, so it listens on port `5173` across your Wi-Fi interface and proxies `/api` to `http://127.0.0.1:8000`.)*

### 4. Windows Defender Firewall prompt

- The first time Vite listens on your LAN interface, Windows may show a **Windows Defender Firewall** prompt for `Node.js JavaScript Runtime`.
- Tick **Private networks, such as my home or work network** (leave **Public networks** unticked) and click **Allow access**.
- If teammates still cannot connect on the same Wi-Fi, allow TCP port `5173` on Private networks in an elevated PowerShell window:

```powershell
New-NetFirewallRule -DisplayName "Paracetamol Vite Preview (5173)" -Direction Inbound -Protocol TCP -LocalPort 5173 -Action Allow -Profile Private
```

- Remove the rule after your team session if you want:

```powershell
Remove-NetFirewallRule -DisplayName "Paracetamol Vite Preview (5173)"
```

### 5. Share the address

Send teammates:

```text
http://<YOUR-LAN-IP>:5173
```

---

## Option B: Share Over the Internet with a Cloudflare Quick Tunnel

No firewall rule or router change is needed.

### 1. Start the backend and frontend (Terminals 1 & 2)

Run Steps 2 and 3 from Option A above so FastAPI is on `http://127.0.0.1:8000` and Vite is on `http://localhost:5173`.

### 2. Install `cloudflared` (first time only)

```powershell
winget install --id Cloudflare.cloudflared
```

### 3. Open the quick tunnel (Terminal 3)

```powershell
cloudflared tunnel --url http://localhost:5173
```

Cloudflare prints a temporary public URL such as:

```text
https://random-words-here.trycloudflare.com
```

Vite already allows `.trycloudflare.com` hosts and proxies `/api/*` to FastAPI automatically. Stop the tunnel anytime with `Ctrl+C`.

---

## Supabase URL Configuration Checklist

Whenever teammates sign up, confirm email, or test **Forgot password** from a shared preview address, update **Supabase → Authentication → URL Configuration**:

### For Same Wi-Fi (LAN)
- **Site URL:** `http://<YOUR-LAN-IP>:5173` *(or keep `http://localhost:5173` if you only test locally)*
- **Redirect URLs — add:**
  - `http://<YOUR-LAN-IP>:5173/auth/reset`
  - `http://<YOUR-LAN-IP>:5173/**`

### For Cloudflare Quick Tunnel
- **Site URL:** `https://<your-tunnel>.trycloudflare.com`
- **Redirect URLs — add:**
  - `https://<your-tunnel>.trycloudflare.com/auth/reset`
  - `https://<your-tunnel>.trycloudflare.com/**`

### After Team Preview Ends
- Remove temporary LAN or `.trycloudflare.com` entries from Supabase **Redirect URLs** and set **Site URL** back to `http://localhost:5173` (or your Vercel production URL).
