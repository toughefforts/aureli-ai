# Render Par AURELI AI Host Karne Ka Simple Step-by-Step Guide

Is guide me simple steps diye gaye hain jisse aap apna GitHub repo (`toughefforts/aureli-ai`) **Render** par live deploy kar sakte hain.

---

## Step 1: Online MySQL Database Banayein (Zaroori)
Render par local MySQL (`localhost:3306`) nahi chalta, isliye ek Cloud MySQL database banayein:

1. **Aiven**, **Railway**, ya **TiDB Cloud** par free **MySQL 8.0** database create karein.
2. Wahan se apna **`DATABASE_URL`** copy karein (example: `mysql://user:pass@host:3306/aureli_ai?sslaccept=strict`).
3. Local terminal se ek baar schema push kar dein:
   ```bash
   npx prisma db push
   ```

---

## Step 2: Render Account Banayein & GitHub Repo Connect Karein

1. [render.com](https://render.com) par jayein aur **GitHub** se login karein.
2. Dashboard par **"New +"** → **"Web Service"** par click karein.
3. Apni GitHub repository **`toughefforts/aureli-ai`** select karke **"Connect"** par click karein.

---

## Step 3: Build & Start Settings Fill Karein

Web Service page par ye settings daalein:
- **Name:** `aureli-ai`
- **Region:** Singapore (India ke liye fastest) ya nearest region
- **Branch:** `main`
- **Runtime:** `Node`
- **Build Command:**
  ```bash
  npm install && npm run build
  ```
- **Start Command:**
  ```bash
  npx next start -p ${PORT:-3001}
  ```
- **Instance Type:** `Free` (testing ke liye) ya `Starter`

---

## Step 4: Render Me Environment Variables (APIs) Daalein

Neeche **"Environment Variables"** section me **"Add Environment Variable"** par click karke ye keys add karein:

### A. Zaroori Variables (Must Add)

| Key | Value / Kaha Se Milegi |
| :--- | :--- |
| `NODE_ENV` | `production` |
| `DATABASE_URL` | Step 1 wali Cloud MySQL connection string |
| `AUTH_SECRET` | 32+ characters ka random strong secret |
| `ENCRYPTION_SECRET` | Exact 64 hex characters (e.g. `e9a2f7c4b1d38e652a90f14c8d7e63b2a5c4d3e2f1a0b9c8d7e6f5a4b3c2d1e0`) |
| `APP_URL` | Aapka Render live URL (e.g. `https://aureli-ai.onrender.com`) |

### B. AI Chat & Image Generation APIs

| Key | Value / Kaha Se Milegi |
| :--- | :--- |
| `GEMINI_API_KEY` | [Google AI Studio](https://aistudio.google.com/apikey) se `AIza...` API key |
| `IMAGE_PROVIDER` | `auto` (ya `cloudflare` / `pollinations`) |
| `IMAGE_MODEL` | `@cf/black-forest-labs/flux-1-schnell` |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare Dashboard → Workers & Pages → **Account ID** |
| `CLOUDFLARE_API_TOKEN` | Cloudflare Profile → API Tokens → **Workers AI** token |

### C. Optional APIs

| Key | Purpose |
| :--- | :--- |
| `GOOGLE_SEARCH_API_KEY` | Google Custom Search JSON API key (optional) |
| `GOOGLE_SEARCH_ENGINE_ID` | Google Search Engine ID (optional) |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` | Razorpay payments ke liye (optional) |

---

## Step 5: Deploy Karein

1. **"Create Web Service"** par click karein.
2. Render logs me build (`prisma generate` + `next build`) complete hone ka wait karein (2–4 minutes).
3. Live status aane par top par diye URL (e.g. `https://aureli-ai.onrender.com`) ko open karke test karein!
