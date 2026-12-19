**Repository Tree**

Project tree and concise description of each file/folder.

**Root**
- **[docs/](docs/README.md)**: Beginner-to-interview documentation (12 guides covering RAG, backend, frontend, security, performance and Q&A).
- **[README.md](README.md)**: Project overview, quickstart, architecture and screenshots.
- **[.gitignore](.gitignore)**: Git ignore rules for env files, build artifacts, uploads and IDE caches.
- **[start-production.bat](start-production.bat)**: Windows production startup script — sets up venv, installs deps, starts backend and frontend.
- **[start-production.sh](start-production.sh)**: POSIX production startup script (Linux/Mac) — provisions venv, installs deps, starts backend/frontend.

**backend/**
- **[backend/app.py](backend/app.py)**: Main Flask API server. Handles `/health`, `/status`, `/upload` (creates an isolated chat session), `/chat`, `/clear` (deletes one session), plus rate limits, CORS, security headers and the Gemini call.
- **[backend/rag_store.py](backend/rag_store.py)**: Per-session, in-memory RAG store for one document: PDF parsing (pypdf, with page/text caps), chunking, TF-IDF vectorizer and cosine-similarity retrieval. Nothing is written to disk.
- **[backend/requirements.txt](backend/requirements.txt)**: Python dependencies for the backend and deployment.

**frontend/**
- **[frontend/index.html](frontend/index.html)**: SPA HTML entry; mounts the React app.
- **[frontend/package.json](frontend/package.json)**: Frontend dependencies and `dev`/`build`/`preview` scripts (Vite + React + Tailwind).
- **[frontend/package-lock.json](frontend/package-lock.json)**: NPM lockfile (exact dependency tree).
- **[frontend/vite.config.js](frontend/vite.config.js)**: Vite configuration (React plugin, dev server port).
- **[frontend/postcss.config.js](frontend/postcss.config.js)**: PostCSS config enabling Tailwind and autoprefixer.
- **[frontend/tailwind.config.js](frontend/tailwind.config.js)**: Tailwind CSS customizations (colors, animations, content paths).

**frontend/src/**
- **[frontend/src/main.jsx](frontend/src/main.jsx)**: React entrypoint — renders `App` inside an `ErrorBoundary`.
- **[frontend/src/index.css](frontend/src/index.css)**: Tailwind imports and custom CSS utilities/styles used across the app.
- **[frontend/src/config.js](frontend/src/config.js)**: Environment-aware frontend config (API base URL, file size/timeout limits).
- **[frontend/src/api.js](frontend/src/api.js)**: HTTP wrappers for backend endpoints: `uploadPdf`, `askQuestion`, `clearDocuments`, `getStatus`.
- **[frontend/src/App.jsx](frontend/src/App.jsx)**: Top-level React component managing global state and switching between the landing/upload flow and the chat UI.

**frontend/src/components/**
- **[frontend/src/components/LandingPage.jsx](frontend/src/components/LandingPage.jsx)**: Landing page layout combining hero, upload UI and feature sections.
- **[frontend/src/components/PdfUpload.jsx](frontend/src/components/PdfUpload.jsx)**: Drag-and-drop / file dialog upload component; validates PDF, calls `uploadPdf`, and notifies parent on success.
- **[frontend/src/components/ChatInterface.jsx](frontend/src/components/ChatInterface.jsx)**: Chat page layout that composes `ChatBox` and `HybridPdfViewer` alongside the header.
- **[frontend/src/components/ChatBox.jsx](frontend/src/components/ChatBox.jsx)**: Chat input and message list; sends queries to backend via `askQuestion` and displays responses + sources.
- **[frontend/src/components/HybridPdfViewer.jsx](frontend/src/components/HybridPdfViewer.jsx)**: PDF viewer with iframe/object/embed fallbacks, download and open controls.
- **[frontend/src/components/Header.jsx](frontend/src/components/Header.jsx)**: App header used on landing and chat screens; contains actions like upload new and clear documents.
- **[frontend/src/components/ErrorBoundary.jsx](frontend/src/components/ErrorBoundary.jsx)**: React error boundary to display a friendly error UI in development/production.
- **[frontend/src/components/HeroSection.jsx](frontend/src/components/HeroSection.jsx)**: Marketing hero content for the landing page.
- **[frontend/src/components/FeatureStats.jsx](frontend/src/components/FeatureStats.jsx)**: Small feature/statistics UI block used on the landing page.
- **[frontend/src/components/AuthorSection.jsx](frontend/src/components/AuthorSection.jsx)**: Creator/credits card with links to the author.

**screenshots/**
- **[screenshots/.gitkeep](screenshots/.gitkeep)**: Keep the screenshots folder tracked.
- **[screenshots/Pdf RAG Chat SS1.png](screenshots/Pdf%20RAG%20Chat%20SS1.png)**: Example UI screenshot 1.
- **[screenshots/Pdf RAG Chat SS2.png](screenshots/Pdf%20RAG%20Chat%20SS2.png)**: Example UI screenshot 2.
- **[screenshots/Pdf RAG Chat SS3.png](screenshots/Pdf%20RAG%20Chat%20SS3.png)**: Example UI screenshot 3.

---

If you want, I can:
- update or expand any file descriptions,
- generate a visual tree (ASCII), or
- open a specific file and add inline documentation/comments.
