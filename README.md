# 🤖 RAG Chat - AI-Powered PDF Chat Application

A **production-ready** RAG (Retrieval-Augmented Generation) chat system that enables intelligent conversations with PDF documents using Google Gemini AI.

![React](https://img.shields.io/badge/React-18.2.0-blue?logo=react)
![Python](https://img.shields.io/badge/Python-3.9+-green?logo=python)
![Flask](https://img.shields.io/badge/Flask-Latest-orange?logo=flask)
![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3.4+-blue?logo=tailwindcss)


## ✨ Key Features

- 📄 **Chat with any PDF** – ask questions in plain English, in any language
- 📍 **Page citations** – every answer links to the page it came from; click a chip and the viewer jumps there
- 🔒 **Private by design** – the server never stores your file: it keeps only extracted text, in memory, per chat, and forgets it when you leave
- 🧱 **Isolated chats** – every upload is its own session behind an unguessable token; users can never see each other's documents
- ⚡ **Fast retrieval** – PDF → chunks → TF-IDF index → cosine-similarity search; only the best passages go to Gemini
- 🛡️ **Hardened backend** – rate limits, daily spend cap, strict upload validation, prompt-injection mitigations, security headers
- 🎨 **Polished, smooth UI** – React + Tailwind + Framer Motion, tuned to run smoothly on Firefox and low-end PCs
- 🖥️📱 **Two layouts** – *Focus* (chat full-width, PDF slides in) and *Split* (chat + PDF side by side), mobile friendly

## 📸 Screenshots

> Screenshots were taken with the built-in mock backend (`npm run dev:mock`), so the answer text is a placeholder. The original-design chat screenshot used a real upload and a sample answer.

<div align="center">
  <img src="screenshots/01-landing-hero.png" alt="Landing page with the drag-and-drop upload" width="760" />
  <br><sub><b>Landing page</b> – drop a PDF, or drag the sample resume into the tray</sub>
  <br><br>
  <img src="screenshots/02-features.png" alt="Feature tiles" width="760" />
  <br><sub><b>Features</b> – animated demos of retrieval, citations and split view</sub>
  <br><br>
  <img src="screenshots/03-how-it-works.png" alt="How it works" width="760" />
  <br><sub><b>How it works</b></sub>
  <br><br>
  <img src="screenshots/04-processing.png" alt="Processing screen" width="760" />
  <br><sub><b>Processing</b> – reading and indexing the document</sub>
  <br><br>
  <img src="screenshots/05-chat-focus.png" alt="Focus layout" width="760" />
  <br><sub><b>Focus layout</b> – chat full-width, PDF opens in a drawer</sub>
  <br><br>
  <img src="screenshots/06-chat-split.png" alt="Split layout" width="760" />
  <br><sub><b>Split layout</b> – chat and PDF side by side; click a page chip to jump</sub>
</div>

## 🎬 Live demo without a backend (`/demo`)

`/demo` is the **same new UI** with every response stubbed: no backend, no Gemini key and no API quota are involved. It's meant for showing the app to people. Upload any PDF (or drag the sample resume) and ask questions; the replies are scripted, chosen by keywords such as *summarize*, *key takeaways*, *notice period* or *dates*, with clickable page chips.

| | URL (local) |
|---|---|
| 🎬 Demo (scripted answers) | http://localhost:3000/demo |
| ✨ Live app (real backend + Gemini) | http://localhost:3000/ |
| 🕰️ Original design | http://localhost:3000/old |

<div align="center">
  <img src="screenshots/09-demo-mode.png" alt="Demo mode" width="760" />
  <br><sub><b>/demo</b> – the real UI with stubbed answers</sub>
</div>

How it works: `mockApi.isDemo()` is true on `/demo`, so `api.js` never calls `fetch` (the same mock layer as `?mock=1` / `npm run dev:mock`). The Vite build also writes `dist/demo/index.html`, so static hosts serve `/demo` without any rewrite rule.

## 🕰️ Compare with the original design (`/old`)

The very first version of the UI is preserved and served next to the new one, so you can show people the before and after:

| | URL (local) |
|---|---|
| ✨ New design | http://localhost:3000/ |
| 🕰️ Original design (2025) | http://localhost:3000/old |

Each has a link to the other (the original has a "← See the new design" pill). The original UI uses the same backend, adapted only for the new per-chat session API.

<div align="center">
  <img src="screenshots/07-old-ui-landing.png" alt="Original design landing" width="48%" />
  <img src="screenshots/01-landing-hero.png" alt="New design landing" width="48%" />
  <br><sub><b>Original</b> (left) vs <b>new</b> (right)</sub>
  <br><br>
  <img src="screenshots/08-old-ui-chat.png" alt="Original design chat" width="760" />
  <br><sub><b>Original design</b> – chat with the PDF beside it</sub>
</div>

How it works: the original source lives in `frontend/legacy/` and is built as a separate static app under `frontend/public/old/` (Vite copies it into `dist/old`). It reuses the main app's `node_modules`. Rebuild it with `cd frontend && npm run build:legacy` after changing anything in `frontend/legacy/`. It picks its API URL at runtime: `127.0.0.1:5000` on localhost, `VITE_API_BASE` elsewhere.

> Static hosts: `/old` must resolve to `/old/index.html`. Vercel and Netlify do this automatically; on others, add a rewrite or redirect from `/old` to `/old/`.

## 📚 Full documentation

New to the project? Read the guide in [`docs/`](docs/README.md): written for beginners and interview preparation, with diagrams and code walk-throughs.

| Doc | Topic |
|---|---|
| [01 Big picture](docs/01-big-picture.md) | What RAG is, system design, tech stack and why |
| [02 Request flow](docs/02-request-flow.md) | Upload and chat, step by step, with real JSON |
| [03 Chunking & search](docs/03-rag-chunking-and-search.md) | Chunking, TF-IDF, cosine similarity, prompt building |
| [04 Backend deep dive](docs/04-backend-deep-dive.md) | `app.py` and `rag_store.py` explained |
| [05 Sessions, storage & privacy](docs/05-sessions-storage-privacy.md) | Why the PDF isn't stored, sessions, clearing |
| [06 Security](docs/06-security.md) | Threats, fixes, what is still open |
| [07 Frontend architecture](docs/07-frontend-architecture.md) | React app, state machine, API layer |
| [08 Every frontend file](docs/08-frontend-files.md) | What each file does |
| [09 Performance](docs/09-performance.md) | Why it stuttered on Firefox and how it was fixed |
| [10 Run, test, deploy](docs/10-run-test-deploy.md) | Env vars, running, deploying |
| [11 Interview prep](docs/11-interview-prep.md) | Pitch, Q&A, limitations, roadmap |
| [12 Glossary](docs/12-glossary.md) | Every term in plain English |

## 🚀 Quick Start

### Run Locally (Development)

You need **two terminals**: one for the backend (port `5000`) and one for the frontend (port `3000`).

**1. Configure environment variables (one time)**

```bash
# macOS / Linux / Git Bash
cp backend/.env.template backend/.env
cp frontend/.env.template frontend/.env.local
```
```powershell
# Windows PowerShell
Copy-Item backend\.env.template backend\.env
Copy-Item frontend\.env.template frontend\.env.local
```

Then open `backend/.env` and set `GEMINI_API_KEY` to your real key. The backend refuses to start without it. `frontend/.env.local` already points at `http://127.0.0.1:5000`.

**2. Terminal 1: backend (Flask, http://127.0.0.1:5000)**

```powershell
# Windows PowerShell
cd backend
python -m venv venv                # first time only
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt    # first time / when requirements change
python app.py
```
```bash
# macOS / Linux
cd backend
python3 -m venv venv               # first time only
source venv/bin/activate
pip install -r requirements.txt
python app.py
```

Check it's up: open http://127.0.0.1:5000/health (it should return a healthy status).

**3. Terminal 2: frontend (Vite, http://localhost:3000)**

```bash
cd frontend
npm install        # first time / when package.json changes
npm run dev
```

Vite opens http://localhost:3000 in your browser automatically. Upload a PDF and start chatting.

> ⚠️ **Gemini free tier:** a free API key allows only about **20 requests per day** per model, shared by every visitor. When it runs out the chat answers "The AI's daily quota has been used up" until it resets. For a public demo, enable billing on your key or lower `DAILY_MODEL_CALL_CAP`.

**Troubleshooting**

| Problem | Fix |
|---|---|
| `GEMINI_API_KEY environment variable is required` | Set the key in `backend/.env` |
| CORS errors in the browser console | Open the app at `localhost:3000` or `127.0.0.1:3000`, or add your origin to `CORS_ORIGINS` in `backend/.env` |
| Frontend can't reach the API | Make sure the backend is running and `VITE_API_BASE` in `frontend/.env.local` is `http://127.0.0.1:5000`. Restart `npm run dev` after changing it. |
| Port 5000 or 3000 already in use | Stop the other process using that port |
| `python-magic` / libmagic error on Linux/macOS | Install libmagic (`apt install libmagic1` or `brew install libmagic`). Windows uses `python-magic-bin`. |
| `Activate.ps1 cannot be loaded` (PowerShell) | Run `Set-ExecutionPolicy -Scope Process RemoteSigned`, then activate again |

### Production Startup
```bash
# Windows
start-production.bat

# Linux/Mac
./start-production.sh
```

## 📋 Prerequisites

- **Python 3.9+** - Backend runtime
- **Node.js 16+** - Frontend development
- **Google Gemini API Key** - [Get one here](https://makersuite.google.com/app/apikey)

## 🛠️ Tech Stack

**Frontend:**
- React 18 + Vite
- Tailwind CSS
- Framer Motion (animations)
- Lenis (smooth scrolling)
- Lucide React Icons
- Responsive Design

**Backend:**
- Python Flask
- Google Gemini AI
- TF-IDF + cosine-similarity retrieval (scikit-learn)
- PDF Processing (pypdf)
- Flask-Limiter (rate limits), Flask-CORS, python-magic (file-type sniffing)

**Architecture:**
- RESTful API
- Component-based Frontend
- RAG (Retrieval-Augmented Generation)
- Environment-based Configuration

## 🏗️ Project Architecture

```mermaid
flowchart LR
    U["Browser (React)"] -- "PDF" --> B["Flask API"]
    B -- "text → chunks → TF-IDF<br/>kept in RAM per chat" --> S[("SESSIONS<br/>chat_id → index")]
    U -- "question + chat_id" --> B
    B -- "top chunks + question" --> G["Google Gemini"]
    G -- "answer" --> B
    B -- "answer + page numbers" --> U
```

```
rag-chat/
├── backend/                     # Flask API server
│   ├── app.py                  # Routes (/health, /status, /upload, /chat, /clear), sessions, limits, Gemini call
│   ├── rag_store.py            # One-document store: parse PDF, chunk, TF-IDF, cosine-similarity retrieval
│   ├── requirements.txt        # Python dependencies
│   └── .env.template           # Backend env template
│
├── frontend/                    # React + Vite application
│   ├── src/
│   │   ├── main.jsx            # Entry point (ErrorBoundary, optional Lenis smooth scroll)
│   │   ├── App.jsx             # Top-level state machine: landing → ingesting → chat (chat view lazy-loaded)
│   │   ├── api.js              # Backend calls; remembers the chat_id
│   │   ├── mockApi.js          # Fake backend (npm run dev:mock)
│   │   ├── config.js           # API base URL, upload limit
│   │   ├── perf.js             # Detects Firefox / weak hardware and tags <html> for cheaper CSS
│   │   ├── index.css           # Tailwind + custom styles + performance layer
│   │   └── components/         # Landing, upload, processing, chat, PDF viewer, shared UI
│   ├── legacy/                 # Source of the ORIGINAL UI, built into public/old and served at /old
│   ├── public/old/             # Built original UI (generated by npm run build:legacy)
│   ├── .env.template           # Frontend env template
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.js          # Dev server (port 3000) + build chunking
│
├── docs/                        # Full beginner-to-interview documentation
├── screenshots/                 # README images
├── start-production.bat / .sh   # Startup scripts
└── README.md
```

**How it works:** `/upload` validates the file, extracts text with pypdf, splits each page into overlapping 1000-character chunks, builds a TF-IDF index and stores it **in memory** under a random `chat_id`; the file itself is discarded. For each question, `/chat` retrieves the most similar chunks by cosine similarity, sends them to Gemini inside a tagged prompt with a system instruction, and returns the answer with page numbers. The PDF you see in the viewer is your own local copy (a `blob:` URL); the server never serves it. See [docs/05](docs/05-sessions-storage-privacy.md).

### API

| Endpoint | Purpose | Limits (per IP) |
|---|---|---|
| `GET /health` | Uptime check | default |
| `POST /upload` | Multipart `file` (+ optional `chat_id` of the previous chat). Returns `chat_id` | 3/day, 2/min |
| `POST /chat` | JSON `{query, chat_id, k?}` → `{answer, sources[], messages_remaining}` | 10/min, 25 per chat |
| `POST /clear` | JSON `{chat_id}` – deletes that chat only | 30/hour |

## 🚀 Production Deployment

### Quick Deploy Options
- **Frontend**: [Vercel](https://vercel.com/) or [Netlify](https://netlify.com/)
- **Backend**: [Railway](https://railway.app/) or [Render](https://render.com/)

### Environment Configuration
```bash
# Backend (.env)
GEMINI_API_KEY=your_api_key_here
FLASK_ENV=production
CORS_ORIGINS=https://your-frontend.com
TRUST_PROXY=1            # only when behind a proxy (Render, ngrok, nginx)

# Run ONE worker: chat sessions live in process memory
# gunicorn -w 1 --threads 8 -b 127.0.0.1:5000 app:app

# Frontend (.env.local)
VITE_API_BASE=https://your-backend-url.com
```

## 💼 The slot under every answer

A card appears under the **latest answer only**, once it has finished typing. By default it is a **"Built by … · open to full-time roles & freelance work"** quiet one-line strip (`frontend/src/components/MakerCard.jsx`) with the maker's LinkedIn, GitHub and X buttons (set in `AUTHOR` in `frontend/src/components/ui.jsx`). Visitors can dismiss it.

**See and test it with no backend** (uses the built-in mock server):

```bash
cd frontend
npm install
npm run dev:mock        # then open http://localhost:3000, upload any PDF, ask something
```

Flags: `VITE_MAKER_CARD=0` (or `?maker=0` while testing) hides the maker card.

### Optional: sponsored ads

The same slot can show a sponsored card, always labelled **Ad** (`AdCard.jsx`; ads and matching in `frontend/src/ads.js`). It is off by default. Turn it on with `VITE_ADS_ENABLED=1`, or add `?ads=1` to the URL to preview. `?ad=ledgerly` forces a specific demo ad (`northwind`, `ledgerly`, `clauseable`, `signly`, `pdftoolkit`).

The bundled ads are **demo ads from made-up brands, so they earn nothing**. To earn, replace them in `ads.js` with real sponsors or affiliate links (keep `rel="sponsored"` and the "Ad" label), or plug in an ad network. Matching uses only the user's question, locally in the browser. Never send PDF contents to advertisers.

### Tip jar

A small "Support the project" row sits under the chat box. **It stays hidden until you configure it**, so add either (or both) to `frontend/.env.local` (and to your host's environment variables for production):

```bash
VITE_TIP_URL=https://ko-fi.com/yourname      # Ko-fi, Buy Me a Coffee, GitHub Sponsors, …
VITE_UPI_ID=yourname@okaxis                  # optional: a UPI ID, no platform account needed
```

To preview before you have either, run `npm run dev:mock` and add `?tip=https://ko-fi.com/demo&upi=demo@upi` to the URL. That override only works in dev; production builds ignore it on purpose.

## 🔐 Security Features

- ✅ **Per-chat isolation** – separate in-memory index, quota and cache per upload; 192-bit random `chat_id`
- ✅ **No file storage** – PDFs are never written to disk; nothing to leak or clean up
- ✅ **Authenticated clearing** – `/clear` only deletes the caller's own chat
- ✅ **Upload hardening** – size cap, `%PDF-` header + libmagic check, page / text / chunk caps, safe error messages
- ✅ **Abuse control** – per-IP rate limits, 25 messages per chat, 200-session cap, global daily Gemini-call cap
- ✅ **Prompt-injection mitigation** – system instruction, tagged untrusted excerpts, delimiter stripping
- ✅ **Safe defaults** – debug mode off unless `FLASK_DEBUG=1`, localhost binding, strict CORS (no wildcard), CSP / nosniff / no-store headers, HSTS over HTTPS
- ✅ **XSS-safe rendering** – answers are rendered as React elements, never raw HTML
- ✅ **Secrets** – `.env` files are git-ignored; the frontend holds no secrets

Known limitations and what is still open are listed honestly in [docs/06-security.md](docs/06-security.md).

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 👨‍💻 Developer

**Nikhil Shrivastava**

[![LinkedIn](https://img.shields.io/badge/LinkedIn-0077B5?style=for-the-badge&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/nikhil304/)
[![GitHub](https://img.shields.io/badge/GitHub-100000?style=for-the-badge&logo=github&logoColor=white)](https://github.com/nikhil-304)

*A passionate developer creating innovative AI solutions for document processing and intelligent conversations.*

---

⭐ **Star this repository if you found it helpful!**

📧 **Questions?** Feel free to reach out via LinkedIn or create an issue in this repository.
