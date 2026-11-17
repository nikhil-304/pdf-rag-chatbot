# 🤖 RAG Chat - AI-Powered PDF Chat Application

A **production-ready** RAG (Retrieval-Augmented Generation) chat system that enables intelligent conversations with PDF documents using Google Gemini AI.

![React](https://img.shields.io/badge/React-18.2.0-blue?logo=react)
![Python](https://img.shields.io/badge/Python-3.8+-green?logo=python)
![Flask](https://img.shields.io/badge/Flask-Latest-orange?logo=flask)
![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3.4+-blue?logo=tailwindcss)


## ✨ Key Features

- 🔍 **Smart PDF Analysis** - Upload and chat with any PDF document
- 🤖 **AI-Powered Responses** - Leverages Google Gemini AI for accurate answers
- 📱 **Responsive Design** - Optimized for desktop, tablet, and mobile
- 🔒 **Secure Processing** - Documents processed locally with proper security
- ⚡ **Fast Retrieval** - Efficient vector search and document chunking
- 🎨 **Modern Interface** - Clean UI built with React and Tailwind CSS

## 📸 Live Screenshots

Below are some live screenshots of the project interface:

<div align="center">
    <img src="screenshots/Pdf%20RAG%20Chat%20SS1.png" alt="Screenshot 1" width="600" />
    <br>
    <img src="screenshots/Pdf%20RAG%20Chat%20SS2.png" alt="Screenshot 2" width="600" />
    <br>
    <img src="screenshots/Pdf%20RAG%20Chat%20SS3.png" alt="Screenshot 3" width="600" />
</div>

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

- **Python 3.8+** - Backend runtime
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

**Architecture:**
- RESTful API
- Component-based Frontend
- RAG (Retrieval-Augmented Generation)
- Environment-based Configuration

## 🏗️ Project Architecture

```
rag-chat/
├── backend/                     # Flask API server
│   ├── app.py                  # Routes: /health, /status, /upload, /chat, /clear
│   ├── rag_store.py            # PDF parsing, chunking, TF-IDF + cosine-similarity retrieval
│   ├── requirements.txt        # Python dependencies
│   ├── .env.template           # Backend env template
│   └── uploads/                # PDF file storage (gitignored)
│
├── frontend/                    # React + Vite application
│   ├── src/
│   │   ├── main.jsx            # Entry point (wraps App in ErrorBoundary)
│   │   ├── App.jsx             # Top-level state; switches landing <-> chat
│   │   ├── api.js              # Backend API calls
│   │   ├── mockApi.js          # Mock backend (npm run dev:mock)
│   │   ├── config.js           # API base URL, upload limits
│   │   ├── index.css           # Tailwind + custom styles
│   │   └── components/
│   │       ├── LandingPage.jsx, BentoGrid.jsx, FlowStream.jsx,
│   │       │   CyclingWord.jsx, Mascots.jsx, ProductWindow.jsx   # Landing / hero
│   │       ├── PdfUpload.jsx, Overlays.jsx                       # Upload + processing loader
│   │       ├── ChatInterface.jsx, ChatBox.jsx, LayoutPicker.jsx,
│   │       │   HybridPdfViewer.jsx                               # Chat (split/focus layouts) + PDF viewer
│   │       └── Header.jsx, Footer.jsx, ErrorBoundary.jsx, ui.jsx # Shared UI
│   ├── .env.template           # Frontend env template
│   ├── package.json            # Node.js dependencies and scripts
│   ├── tailwind.config.js      # Tailwind configuration
│   └── vite.config.js          # Vite config (dev server on port 3000)
│
├── screenshots/                 # README images
├── start-production.bat / .sh   # Production startup scripts
└── README.md
```

**How it works:** the upload endpoint extracts text from the PDF, splits it into chunks and builds a TF-IDF index. For each question, `/chat` retrieves the most similar chunks by cosine similarity and sends them as context to Google Gemini to generate the answer.

## 🚀 Production Deployment

### Quick Deploy Options
- **Frontend**: [Vercel](https://vercel.com/) or [Netlify](https://netlify.com/)
- **Backend**: [Railway](https://railway.app/) or [Render](https://render.com/)

### Environment Configuration
```bash
# Backend (.env)
GEMINI_API_KEY=your_api_key_here
FLASK_ENV=production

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

- ✅ Environment variables for API keys
- ✅ Comprehensive .gitignore
- ✅ CORS configuration
- ✅ Secure file upload handling
- ✅ No sensitive data in repository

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
