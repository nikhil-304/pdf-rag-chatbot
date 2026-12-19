# 2 · Request Flow — what happens, step by step

This is the most important doc for interviews. If you can narrate these two flows from memory, you
understand the project.

Vocabulary you need right now:

- **Endpoint / route** – a URL the backend listens on, e.g. `POST /upload`.
- **JSON** – a text format for data: `{"query": "hello"}`.
- **`chat_id`** – a random secret string the backend gives you after an upload. It identifies *your* chat.
  Think of it as a **cloakroom ticket**: hand in your coat (PDF), get a ticket, show the ticket later to get
  your coat. Nobody else's ticket opens your coat.

---

## 2.1 Flow A — Uploading a PDF

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant FE as Frontend (React)
    participant BE as Backend (Flask)
    participant RAG as RAGStore
    participant MEM as SESSIONS (RAM)

    User->>FE: Drops resume.pdf
    FE->>FE: validate(): is it a PDF? ≤ 10 MB?
    FE->>FE: show processing screen, start 3-second minimum timer
    FE->>BE: POST /upload (multipart form: file, replace_all, chat_id?)
    BE->>BE: rate limit check (3/day, 2/min per IP)
    BE->>BE: extension is .pdf? read bytes ≤ 10 MB?
    BE->>BE: looks_like_pdf(): "%PDF-" header + libmagic
    BE->>RAG: index_pdf(BytesIO(bytes))
    RAG->>RAG: pypdf reads each page's text
    RAG->>RAG: cut text into 1000-char chunks (200 overlap)
    RAG->>RAG: fit TF-IDF → matrix of numbers
    RAG-->>BE: store (chunks + matrix)
    BE->>MEM: create_session(store) → chat_id
    BE-->>FE: { chat_id, filename, total_documents, max_messages }
    Note over BE: the raw PDF bytes are now garbage-collected
    FE->>FE: remember chat_id, make blob: URL of the original file
    FE->>User: chat screen opens
```

### Step by step, with the actual code

**Step 1 — The frontend sends the file** (`frontend/src/api.js`):

```js
export async function uploadPdf(file, replaceAll = true) {
  const fd = new FormData();
  fd.append("file", file);
  fd.append("replace_all", replaceAll.toString());
  if (currentChatId) fd.append("chat_id", currentChatId); // lets the server free the previous chat
  const res = await fetch(`${API_BASE}/upload`, { method: "POST", body: fd });
  if (!res.ok) throw new Error(await readError(res, "Upload failed."));
  const data = await res.json();
  currentChatId = data.chat_id || null;   // ← remember the cloakroom ticket
  return data;
}
```

`FormData` is how browsers send files. `currentChatId` is a plain JavaScript variable (not saved
anywhere) – so refreshing the page forgets it.

**Step 2 — The backend validates** (`backend/app.py`, `upload_pdf`):

```python
file = request.files.get("file")
if file is None:                       return jsonify({"error": "No file part"}), 400
if not file.filename.lower().endswith(".pdf"):
                                       return jsonify({"error": "Invalid file type. Please upload a PDF."}), 400

data = file.stream.read(MAX_UPLOAD_SIZE + 1)       # read at most 10 MB + 1 byte
if len(data) > MAX_UPLOAD_SIZE:        return jsonify({"error": "File too large..."}), 413
if not looks_like_pdf(data):           return jsonify({"error": "Invalid file content..."}), 400
```

Why read `MAX + 1` bytes? If we get more than `MAX`, the file is too big — and we never load a 2 GB
file into memory.

**Step 3 — Index it** (`rag_store.py`) → see [doc 03](03-rag-chunking-and-search.md) for the details:

```python
store = RAGStore()
store.index_pdf(io.BytesIO(data), filename, max_pages=MAX_PDF_PAGES)
```

`io.BytesIO(data)` wraps the bytes so pypdf can read them *as if* they were a file, without ever touching
the disk.

**Step 4 — Create the session** and answer:

```python
drop_session(request.form.get("chat_id"))   # free the user's previous chat, if any
chat_id = create_session(store)             # secrets.token_urlsafe(24)
return jsonify({
    "message": "PDF uploaded and indexed successfully",
    "filename": filename,
    "total_documents": len(store.doc_texts),   # number of chunks
    "chat_id": chat_id,
    "max_messages": MAX_CHAT_MESSAGES,
})
```

A real response:

```json
{
  "chat_id": "TlPwZhOT2-B_5j94-GZylltgql5B58op",
  "filename": "a.pdf",
  "max_messages": 25,
  "message": "PDF uploaded and indexed successfully",
  "total_documents": 1
}
```

**Step 5 — The frontend switches screens** (`App.jsx`):

```js
const [res] = await Promise.all([uploadPdf(file, true), sleep(3000)]);  // wait for BOTH
urlRef.current = URL.createObjectURL(file);   // blob: URL for the viewer
setPdfUrl(urlRef.current);
setPhase("chat");
```

`Promise.all` waits for the upload **and** a 3-second timer. So the beautiful processing animation never
flashes by in a blink on a fast upload.

---

## 2.2 Flow B — Asking a question

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant FE as ChatBox + api.js
    participant BE as Flask /chat
    participant MEM as SESSIONS
    participant RAG as RAGStore
    participant G as Gemini

    User->>FE: types "What is the notice period?" + Enter
    FE->>BE: POST /chat { query, k:5, chat_id }
    BE->>BE: rate limit (10 / minute / IP)
    BE->>BE: validate query (string, non-empty, ≤ 2000 chars)
    BE->>BE: validate chat_id shape (regex)
    BE->>MEM: look up session; expired? → 404
    BE->>MEM: counter ≥ 25? → 429. else counter += 1
    BE->>MEM: same question answered before? → return cached
    BE->>RAG: retrieve(query, top_k=5)
    RAG-->>BE: 5 best chunks + page numbers + scores
    BE->>BE: build prompt (<excerpts>…</excerpts><question>…</question>)
    BE->>BE: daily model-call cap OK?
    BE->>G: generate_content(system prompt + prompt)
    G-->>BE: answer text
    BE->>MEM: save answer in this session's cache
    BE-->>FE: { answer, sources[], messages_used, messages_remaining }
    FE->>User: types the answer out word by word + page chips
```

### The request

```json
POST /chat
{ "query": "What is the notice period?", "k": 5, "chat_id": "TlPwZhOT2-B_5j94-GZylltgql5B58op" }
```

### The backend, in the order the code runs

```python
# 1. Is the body valid JSON and a dict?
data = request.get_json(silent=True)
if not isinstance(data, dict): return ... 400

# 2. Is the query a non-empty string under 2000 characters?
query = data.get("query", data.get("message", ""))

# 3. k = how many chunks to retrieve, forced into the range 1..10
k = max(1, min(int(data.get("k", 5)), 10))

# 4. Does this chat_id even look like one of ours? (16–64 URL-safe characters)
CHAT_ID_RE = re.compile(r"^[A-Za-z0-9_-]{16,64}$")

# 5. Under a lock: find the session, check expiry, check the 25-message quota, count this message
with LOCK:
    session = SESSIONS.get(chat_id)
    if session is None or time.time() - session["seen"] > SESSION_TTL_SECONDS:
        ... return 404 "This chat has expired. Please upload your PDF again."
    if session["count"] >= MAX_CHAT_MESSAGES:
        ... return 429 "You've reached the 25-message limit..."
    session["count"] += 1
```

Why a **lock**? Flask can serve several requests at the same moment (threads). Without a lock, two
simultaneous requests could both read `count = 24`, both think they're allowed, and both increment — the
quota could be exceeded. `with LOCK:` makes the block run one at a time.

```python
# 6. Per-session cache: asking the exact same question again costs nothing
cache_key = hashlib.sha256(f"{k}|{query.lower()}".encode()).hexdigest()
hit = session["cache"].get(cache_key)
if hit: return reply(hit["answer"], hit["sources"], cached=True)

# 7. Retrieval (the R in RAG)
docs = store.retrieve(query, top_k=k)
if not docs:   # nothing matched → fall back to the first 3 chunks of the document
    docs = [{"score": 0.0, "text": t, "meta": m} for t, m in list(zip(store.doc_texts, store.doc_meta))[:3]]

# 8. Build the prompt (the A in RAG)
excerpts = "\n\n".join(f"[{i}] (page {d['meta']['page']})\n{_neutralise(d['text'])}" for i, d in enumerate(docs, 1))
prompt = f"<excerpts>\n{excerpts}\n</excerpts>\n\n<question>\n{_neutralise(query)}\n</question>"

# 9. Generate (the G in RAG)
response = genai_client.models.generate_content(
    model=MODEL,
    contents=prompt,
    config=types.GenerateContentConfig(system_instruction=SYSTEM_PROMPT, max_output_tokens=2048, temperature=0.3),
)
```

> **Citations are model-reported.** The model replies with JSON `{answer, used_excerpts}`; `sources` in the
> response contains only the excerpts it says it used. Greetings, "who are you?" and out-of-document questions
> therefore come back with `"sources": []` and `"context_used": false` — no page chips. See doc 03 §3.6b.

### The response

```json
{
  "answer": "The notice period is **thirty days**.",
  "sources": [ { "filename": "a.pdf", "page": 1, "score": 0.7071 } ],
  "context_used": true,
  "chat_id": "TlPwZhOT2-B_5j94-GZylltgql5B58op",
  "messages_used": 1,
  "messages_remaining": 24
}
```

### How the frontend shows it (`ChatBox.jsx`)

```js
const res = await askQuestion(question, 5);
const seen = new Set();
const sources = (res.sources || []).filter((s) => {       // de-duplicate "page 3" appearing 3×
  const key = `${s.filename}:${s.page}`;
  if (seen.has(key)) return false;
  seen.add(key);
  return true;
});
addMessage("Assistant", String(res.answer ?? ""), { sources, fresh: true });
```

Then `<Typed>` reveals the answer word by word, `<Markdown>` renders `**bold**` and bullet lists, and each
source becomes a clickable **chip**. Clicking calls `onCite(page)` → `ChatInterface` stores that page →
`HybridPdfViewer` scrolls there.

---

## 2.3 Flow C — Clearing / starting over

```mermaid
sequenceDiagram
    actor User
    participant FE as Frontend
    participant BE as Backend
    User->>FE: clicks "Clear index" (twice — first click "arms" it)
    FE->>BE: POST /clear { chat_id }
    BE->>BE: SESSIONS.pop(chat_id)  (only THAT chat)
    BE-->>FE: { message: "Session cleared" }
    FE->>FE: revoke blob: URL, reset messages, back to landing
```

The first click on *Clear index* only "arms" the button (it turns red); a second click within a moment
confirms. That prevents accidental deletes (see `armed` in `Header.jsx`).

---

## 2.4 What the user sees when things go wrong

| Situation | Backend answer | What the UI shows |
|---|---|---|
| Not a PDF / fake PDF | `400` "Invalid file content…" | Toast on landing page |
| > 10 MB | `413` "File too large…" | Toast (frontend usually catches it first) |
| Scanned PDF (no text) | `400` "No readable text found…" | Toast |
| Password-protected PDF | `400` "Encrypted…not supported" | Toast |
| > 150 pages | `400` "too many pages" | Toast |
| 4th upload in a day | `429` "Upload limit reached…" | Toast |
| Asked > 10 questions in a minute | `429` "Too many messages…" | Red error line in chat |
| 26th question | `429` "25-message limit…" | Red error line in chat |
| Chat expired (2 h idle / server restart) | `404` + `"expired": true` | Red error line: "upload your PDF again" |
| Gemini down | `503` | Red error line; **the message is refunded** |

Next: [03 · RAG: chunking & search →](03-rag-chunking-and-search.md)
