# 10 · Run, Test, Deploy

## 10.1 Environment variables

### Backend — `backend/.env` (copy from `.env.template`)

| Variable | Default | Meaning |
|---|---|---|
| `GEMINI_API_KEY` | **required** | Your Google AI key. Server won't start without it |
| `FLASK_ENV` | `development` | Set `production` for INFO logging and to forbid debug mode |
| `FLASK_DEBUG` | off | `1` enables the debugger. **Never on a reachable server** |
| `CORS_ORIGINS` | `http://localhost:3000,http://127.0.0.1:3000` | Comma-separated list of frontend origins allowed to call the API. No `*` |
| `TRUST_PROXY` | `0` | `1` behind ngrok/Render/nginx so rate limits see real client IPs |
| `PORT` | `5000` | Dev server port |
| `MAX_UPLOAD_SIZE` | 10485760 | Bytes (10 MB) |
| `MAX_PDF_PAGES` | 150 | |
| `MAX_CHAT_MESSAGES` | 25 | Per chat |
| `MAX_QUERY_LENGTH` | 2000 | Characters |
| `MAX_CHAT_SESSIONS` | 200 | Concurrent chats held in RAM |
| `SESSION_TTL_SECONDS` | 7200 | Idle expiry |
| `MAX_CACHE_ENTRIES` | 50 | Cached answers per chat |
| `ASSISTANT_NAME` / `CREATOR_NAME` | PDFChat / Nikhil Shrivastava | What the assistant says when asked who it is |
| `DAILY_MODEL_CALL_CAP` | 3000 | Global Gemini calls per day |

### Frontend — `frontend/.env.local`

| Variable | Meaning |
|---|---|
| `VITE_API_BASE` | Backend URL, e.g. `http://127.0.0.1:5000` |
| `VITE_MOCK=1` | Use the in-browser fake backend |
| `VITE_MAKER_CARD=0` | Hide the "Built by" strip |
| `VITE_ADS_ENABLED=1` | Show demo sponsored cards |
| `VITE_TIP_URL`, `VITE_UPI_ID` | Show the tip jar |

> ⚠️ Every `VITE_*` value ends up in the public JavaScript. **Never put secrets there.**

## 10.2 Run locally

Two terminals.

```powershell
# Terminal 1 — backend
cd backend
python -m venv venv            # first time
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
python app.py                  # http://127.0.0.1:5000/health
```

```powershell
# Terminal 2 — frontend
cd frontend
npm install
npm run dev                    # http://localhost:3000
```

No Python or key yet? `npm run dev:mock` runs the whole UI against the fake backend.

### Gemini free-tier quota (important)

A free Google AI key allows only about **20 requests per day** per model (the exact number can change). It is shared by *all* visitors. When it is used up, Google returns `429 RESOURCE_EXHAUSTED`; the backend turns that into
`503 "The AI's daily quota has been used up. Please try again later."` and refunds the user's message. If you plan to
let people try the app, enable billing on the key, or set `DAILY_MODEL_CALL_CAP` just below the free limit so you
fail with a clear message instead of an error.

### The demo at `/demo`

`/demo` runs the new UI with every response stubbed, so you can show the product with **no backend, no API key and no
quota**. `isDemo()` in `mockApi.js` checks `location.pathname`; `isMock()` is true there, so every function in
`api.js` returns canned data instead of calling `fetch`. Answers are picked by keywords in the question (`SCRIPTED`), with
rotating `FALLBACKS`. A small Vite plugin
(`demoRoute` in `vite.config.js`) serves the app for `/demo` in dev/preview and copies `dist/index.html` to
`dist/demo/index.html` at build time, so static hosts need no rewrite rules.

### The original design at `/old`

`frontend/legacy/` holds the first (2025) UI. `npm run build:legacy` builds it into `frontend/public/old/`, and
Vite copies that into `dist/old` on the normal build, so `/old/` is served as static files next to the new app. The
dev and preview servers redirect `/old` to `/old/` (`oldRedirect` in `vite.config.js`), and `main.jsx` has a fallback for static
hosts that rewrite unknown paths. The legacy app chooses its API URL **at runtime** (localhost → `127.0.0.1:5000`,
otherwise `VITE_API_BASE`) — a static build can't know where it will be served.

## 10.3 Test the backend without a browser

```bash
# health
curl http://127.0.0.1:5000/health

# upload
curl -F "file=@sample.pdf" http://127.0.0.1:5000/upload
#  → {"chat_id":"…","filename":"sample.pdf",…}

# ask
curl -X POST http://127.0.0.1:5000/chat -H "Content-Type: application/json" \
     -d '{"query":"What is this about?","chat_id":"<paste chat_id>"}'

# forget
curl -X POST http://127.0.0.1:5000/clear -H "Content-Type: application/json" -d '{"chat_id":"<paste chat_id>"}'
```

Things to try to *see* the security work:

| Try | Expect |
|---|---|
| `/chat` with no / wrong `chat_id` | `404 … expired` |
| Upload `notes.txt` renamed to `x.pdf` | `400 Invalid file content` |
| 4th upload in a day | `429` |
| 26th question in one chat | `429` limit message |
| `POST /clear` with `{}` | `200` but nothing is deleted |
| Ask about content from another chat | impossible: separate stores |

(The backend was tested in this repo with Flask's test client and generated PDFs, covering upload,
isolation, quota, clear, oversized upload (413), fake PDFs, bad ids and headers.)

## 10.4 Production

### Backend

```bash
pip install -r requirements.txt
FLASK_ENV=production TRUST_PROXY=1 CORS_ORIGINS=https://your-frontend.com \
gunicorn -w 1 --threads 8 -b 127.0.0.1:5000 app:app
```

**Why `-w 1` (one worker)?** Sessions live in the memory of *one process*. With 4 workers, a user's upload
could land in worker A and the next question in worker B, which has never heard of that `chat_id` → random
"chat expired" errors. Threads (`--threads 8`) share memory, so they're fine.

*To scale beyond one process* you would move sessions + rate-limit counters to **Redis** (with TTLs) and the
index would need to be rebuilt or serialised.

### Frontend

```bash
cd frontend
VITE_API_BASE=https://your-backend.com npm run build     # outputs frontend/dist
```

Host `dist/` on Vercel/Netlify/any static host. Add security headers there (CSP, etc.).

### Checklist before going live

- [ ] `GEMINI_API_KEY` set as a host secret (not in the repo)
- [ ] `FLASK_ENV=production`, `FLASK_DEBUG` unset
- [ ] `CORS_ORIGINS` = exactly your frontend URL(s)
- [ ] `TRUST_PROXY=1` only if behind a proxy
- [ ] One gunicorn worker
- [ ] HTTPS everywhere (so HSTS applies)
- [ ] A spend alert on your Google Cloud billing
- [ ] CSP header on the frontend host
- [ ] `npm audit` and `pip-audit` clean

## 10.5 The start scripts

`start-production.bat` / `.sh`: create a virtualenv, `pip install`, start the backend, wait, check
`/health`, `npm install`, then start the **Vite dev server**. Despite the name, they run the *development*
frontend; for a real deployment build and host `dist/` as shown above.

## 10.6 Troubleshooting

| Symptom | Cause / fix |
|---|---|
| `GEMINI_API_KEY environment variable is required` | Fill `backend/.env` |
| Browser console: CORS error | Add your frontend origin to `CORS_ORIGINS`; restart backend |
| "Upload failed. Is the backend running?" | Backend not up or wrong `VITE_API_BASE` (restart `npm run dev` after editing env) |
| "This chat has expired" | Session idle > 2 h, backend restarted, or you refreshed |
| Always rate-limited behind a proxy | Set `TRUST_PROXY=1` |
| `libmagic` error on Linux/macOS | `apt install libmagic1` / `brew install libmagic` |
| "No readable text found" | The PDF is a scan; needs OCR |

Next: [11 · Interview prep →](11-interview-prep.md)
