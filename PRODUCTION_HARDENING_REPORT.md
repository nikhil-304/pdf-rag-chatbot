# Production Hardening Report

## Overview

This report documents all changes made to make the RAG Chatbot backend production-ready.

---

## Files Modified

| File | Change |
|------|--------|
| `backend/requirements.txt` | Added `flask-limiter`, `python-magic-bin`; replaced `PyPDF2` with `pypdf` |
| `backend/rag_store.py` | Replaced `PyPDF2` import with `pypdf` |
| `backend/app.py` | Added rate limiting, caching, magic number verification, health endpoint, structured logging, graceful error handling |

---

## What Was Changed & Why

### 1. Replaced PyPDF2 with pypdf

**Why:** `PyPDF2` is deprecated. `pypdf` is the actively maintained successor with better performance.

**Change in `rag_store.py`:**
```python
# Before
import PyPDF2
reader = PyPDF2.PdfReader(f)

# After
from pypdf import PdfReader
reader = PdfReader(f)
```

---

### 2. IP-Based Upload Rate Limiting (3 PDFs/day)

**Why:** Prevents abuse — without login, limits by IP address.

**How it works:**
- Uses `flask-limiter` with in-memory storage (no Redis needed)
- `/upload` endpoint: **3 uploads per day per IP**
- `/chat` endpoint: **10 requests per minute per IP**
- Global limit: **200 requests per hour per IP**
- When exceeded, returns `429` with message: "Daily limit reached. Please come back tomorrow!"

```python
limiter = Limiter(
    key_func=get_remote_address,
    app=app,
    default_limits=["200 per hour"],
    storage_uri="memory://",
)

@app.route("/upload", methods=["POST"])
@limiter.limit("3 per day")
def upload_pdf():
    ...

@app.route("/chat", methods=["POST"])
@limiter.limit("10 per minute")
def chat():
    ...
```

---

### 3. Response Cache (No Redis)

**Why:** Avoids hitting Gemini API repeatedly for the same question on the same documents.

**How it works:**
- Creates a SHA-256 hash from `query + sorted_indexed_filenames`
- Stores response in a Python dictionary with a timestamp
- Cache TTL: 24 hours (configurable via `CACHE_TTL_SECONDS` env var)
- Cache is cleared when documents are replaced

```python
RESPONSE_CACHE = {}
CACHE_TTL_SECONDS = 86400  # 24 hours

def get_cache_key(query, filename):
    raw = f"{query.strip().lower()}|{filename}"
    return hashlib.sha256(raw.encode()).hexdigest()
```

---

### 4. File Magic Number Verification

**Why:** Checking only `.pdf` extension is insecure. A malicious user can rename `malware.exe` to `malware.pdf`. Magic bytes check verifies the file content is actually a PDF.

**How it works:**
- Uses `python-magic` to read the first 2048 bytes of the uploaded file
- Checks if MIME type is `application/pdf`
- Rejects with 400 if it's not a real PDF

```python
import magic

def verify_pdf_magic(file_stream):
    file_stream.seek(0)
    file_header = file_stream.read(2048)
    file_stream.seek(0)
    mime = magic.from_buffer(file_header, mime=True)
    return mime == "application/pdf"
```

---

### 5. Strict CORS Policy

**Why:** Using `*` (wildcard) CORS in production allows any website to call your API.

**How it works:**
- Reads allowed origins from `CORS_ORIGINS` environment variable
- Defaults to `http://localhost:3000,http://127.0.0.1:3000` for development
- In production, set it to your actual frontend domain

```bash
# In .env for production:
CORS_ORIGINS=https://your-frontend-domain.com
```

---

### 6. Structured Logging

**Why:** `print()` statements are useless for debugging production issues. Structured logs include timestamps, severity levels, IP addresses, and module names.

**Format:** `timestamp | level | module | message`

**Example output:**
```
2026-05-31 18:14:50 | INFO | __main__ | Found 1 existing PDF files: ['doc.pdf']
2026-05-31 18:18:23 | WARNING | __main__ | Rejected upload from 127.0.0.1: file 'fake.pdf' failed magic number check
2026-05-31 18:18:58 | WARNING | __main__ | Rate limit exceeded | ip=127.0.0.1 | endpoint=/upload
```

---

### 7. Graceful Error Handling

**Why:** If Gemini API goes down, the server shouldn't crash or expose stack traces.

**How it works:**
- Gemini API errors return a clean `503 Service Unavailable` JSON response
- Generic errors return `500` without leaking internal details
- Custom `429` and `413` error handlers with friendly messages

```python
try:
    model = genai.GenerativeModel("gemini-2.5-flash-lite")
    response = model.generate_content(prompt)
except Exception as gemini_error:
    return jsonify({
        "error": "The AI service is temporarily unavailable. Please try again in a moment."
    }), 503
```

---

### 8. Health Check Endpoint

**Why:** Essential for uptime monitoring services (UptimeRobot, etc.) and container orchestration.

```python
@app.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "healthy", "uptime": "ok"}), 200
```

---

## Commands I Ran

### Install Dependencies
```bash
cd backend
pip install -r requirements.txt
```

### Verify Imports Work
```bash
python -c "import flask_limiter; import pypdf; import magic; print('All packages OK')"
```

### Syntax Check
```bash
python -c "import py_compile; py_compile.compile('app.py', doraise=True); py_compile.compile('rag_store.py', doraise=True); print('Syntax OK')"
```

### Start Server
```bash
python app.py
```

### Test Health Endpoint
```bash
python -c "import urllib.request, json; r = urllib.request.urlopen('http://127.0.0.1:5000/health'); print(json.loads(r.read()))"
# Output: {'status': 'healthy', 'uptime': 'ok'}
```

### Test Status Endpoint
```bash
python -c "import urllib.request, json; r = urllib.request.urlopen('http://127.0.0.1:5000/status'); print(json.loads(r.read()))"
# Output: {'has_vectorizer': True, 'indexed_file_set': [...], 'total_chunks': 2}
```

---

## How to Test Everything Manually

### Prerequisites
```bash
cd backend
pip install -r requirements.txt
python app.py
```

### Test 1: Health Check
Open browser or use curl:
```bash
curl http://127.0.0.1:5000/health
```
**Expected:** `{"status": "healthy", "uptime": "ok"}`

---

### Test 2: Magic Number Verification (Reject Fake PDF)

Create a text file, rename it to `.pdf`, and try to upload:

```bash
# Create a fake PDF (actually a text file)
echo "this is not a real pdf" > fake.pdf

# Try to upload it using curl
curl -X POST http://127.0.0.1:5000/upload -F "file=@fake.pdf"
```
**Expected:** `400` with `{"error": "Invalid file content. The file is not a valid PDF."}`

---

### Test 3: Upload a Real PDF

```bash
curl -X POST http://127.0.0.1:5000/upload -F "file=@your_real_document.pdf"
```
**Expected:** `200` with `{"message": "PDF uploaded and indexed successfully", ...}`

---

### Test 4: Rate Limiting (3 uploads/day)

Upload 4 PDFs in sequence:
```bash
curl -X POST http://127.0.0.1:5000/upload -F "file=@doc1.pdf"  # 200 OK
curl -X POST http://127.0.0.1:5000/upload -F "file=@doc2.pdf"  # 200 OK
curl -X POST http://127.0.0.1:5000/upload -F "file=@doc3.pdf"  # 200 OK
curl -X POST http://127.0.0.1:5000/upload -F "file=@doc4.pdf"  # 429 REJECTED
```
**Expected on 4th:** `429` with `{"error": "Daily limit reached. Please come back tomorrow!"}`

---

### Test 5: Chat Endpoint

```bash
curl -X POST http://127.0.0.1:5000/chat \
  -H "Content-Type: application/json" \
  -d '{"query": "What is this document about?"}'
```
**Expected:** JSON with `answer`, `sources`, and `context_used` fields.

---

### Test 6: Response Caching

Send the same query twice:
```bash
# First request (calls Gemini API)
curl -X POST http://127.0.0.1:5000/chat \
  -H "Content-Type: application/json" \
  -d '{"query": "Summarize the document"}'

# Second request (served from cache - much faster)
curl -X POST http://127.0.0.1:5000/chat \
  -H "Content-Type: application/json" \
  -d '{"query": "Summarize the document"}'
```
**Expected:** Second response includes `"cached": true` and returns instantly.

---

### Test 7: Chat Rate Limiting (10/min)

Send 11 rapid requests:
```bash
for i in $(seq 1 11); do
  curl -s -o /dev/null -w "%{http_code}\n" -X POST http://127.0.0.1:5000/chat \
    -H "Content-Type: application/json" \
    -d "{\"query\": \"test $i\"}"
done
```
**Expected:** First 10 return `200`, 11th returns `429`.

---

### Test 8: Check Structured Logs

While the server is running, watch the terminal output. Every request will show:
```
2026-05-31 18:14:50 | INFO | __main__ | Upload successful | ip=127.0.0.1 | file=doc.pdf | chunks=15
2026-05-31 18:15:10 | WARNING | __main__ | Rate limit exceeded | ip=127.0.0.1 | endpoint=/upload
```

---

## Test Results (Automated)

| Test | Result |
|------|--------|
| `/health` endpoint | ✅ PASS |
| `/status` endpoint | ✅ PASS |
| Fake PDF rejected by magic bytes | ✅ PASS |
| Valid PDF accepted | ✅ PASS |
| Rate limit (4th upload → 429) | ✅ PASS |
| `/chat` responds correctly | ✅ PASS |

---

## Environment Variables (Production)

Add these to your `.env` file for production deployment:

```env
GEMINI_API_KEY=your_key_here
CORS_ORIGINS=https://your-frontend-domain.com
FLASK_ENV=production
UPLOAD_FOLDER=uploads
MAX_UPLOAD_SIZE=10485760
CACHE_TTL_SECONDS=86400
```

---

## New Dependencies Added

| Package | Version | Purpose |
|---------|---------|---------|
| `pypdf` | >=4.0.0 | Modern PDF parser (replaces deprecated PyPDF2) |
| `flask-limiter` | >=3.5.0 | IP-based rate limiting |
| `python-magic-bin` | >=0.4.14 | File type verification via magic bytes |
