# 5 · Sessions, Storage & Privacy

This doc answers the questions: **"Where is my PDF stored?"**, **"Why isn't it stored?"**, **"What is a
session?"**, **"What happens when I open the PDF?"**, and **"What happens when I clear?"**

## 5.1 The short answer

> **The server never saves your PDF.** It reads the bytes, extracts the text, builds a search index in RAM,
> then lets the bytes go. What stays (in memory only) is the *extracted text chunks* and the index.
> Your original file lives only in **your own browser tab**.

```mermaid
flowchart LR
    subgraph Browser
      F["📄 Original PDF<br/>(File object → blob: URL)"]
      V["PDF viewer (pdf.js / iframe)"]
      F --> V
    end
    subgraph Server["Server RAM only"]
      B["raw bytes<br/>⏱ exist for ~1 second,<br/>then garbage-collected"]
      T["text chunks + page numbers<br/>+ TF-IDF matrix<br/>(lives in a session)"]
      B -. "after indexing" .-> X(("🗑"))
    end
    F -- "upload" --> B
    B --> T
```

## 5.2 Why not store the file? (the reasoning)

| If we stored PDFs on disk… | By not storing them… |
|---|---|
| Users' private documents (contracts, medical, resumes) would sit on our server | There is nothing to steal, leak or subpoena |
| We'd need delete jobs, retention rules, backups, GDPR answers | No cleanup problem: memory empties itself |
| File-system attacks: path traversal (`../../etc/passwd`), filename collisions, disk-filling | None of those attacks are possible |
| Two users uploading `resume.pdf` would collide | No file names are ever used as storage keys |
| The old code re-scanned the `uploads/` folder on **every chat message** | Nothing to scan: faster |

The only genuinely needed data is the **text** (to search and answer), and that is kept for as short a time
as possible.

> **Important honesty:** the relevant excerpts of the PDF *are* sent to Google when Gemini writes an answer.
> "Not stored on our server" ≠ "never leaves the machine". Say this in an interview — it shows maturity.

## 5.3 So how does the viewer show the PDF?

The viewer needs the file, and the server threw it away — so it uses the browser's own copy.

```js
// App.jsx, after a successful upload
urlRef.current = URL.createObjectURL(file);   // "blob:http://localhost:3000/8f2c…"
setPdfUrl(urlRef.current);
```

`URL.createObjectURL(file)` creates a temporary address that points at the file **inside the browser's
memory**. It never touches the network.

```mermaid
sequenceDiagram
    participant U as User
    participant B as Browser memory
    participant S as Server
    U->>B: picks resume.pdf (a File object)
    B->>S: uploads a COPY
    S->>S: extract text, keep chunks, forget file
    B->>B: createObjectURL(file) → blob: URL
    Note over B: viewer reads the blob: URL — zero server traffic
    U->>B: clicks "p.3" under an answer
    B->>B: viewer scrolls to page 3 of its local copy
```

* **Desktop:** the viewer is an `<iframe src="blob:…#page=3&view=FitH">` — the browser's built-in PDF viewer.
  The `#page=3` part is how a citation chip jumps to a page (the iframe is re-created with `key={page}`).
* **Mobile:** `pdfjs-dist` fetches the blob URL and draws pages onto `<canvas>` elements
  (`HybridPdfViewer.jsx → MobilePdfCanvas`).
* **Open in new tab / Download:** both just use the same blob URL.

### How a citation links the two halves
The server only knows *page numbers* (stored in each chunk's metadata). The browser has the real pages.
`page: 3` from the server + the local PDF = "scroll to page 3". The two sides never need to share the file.

## 5.4 What is a session?

A **session** is the server's memory of *one* chat. Created by `/upload`, identified by `chat_id`.

```python
SESSIONS[chat_id] = {
    "store":   <RAGStore>,   # this chat's chunks + index (one document)
    "count":   0,            # messages used (limit 25)
    "created": 1734600000.0,
    "seen":    1734600000.0, # last activity, for expiry
    "cache":   {},           # question → answer, only for this chat
}
```

Why sessions at all? Because the backend **must remember which chunks belong to whom**. With a single
global store (the old design) every visitor searched the same pile.

### The `chat_id` is a bearer token
Whoever holds the `chat_id` can use that chat — just like a house key. So it must be impossible to guess:

```python
cid = secrets.token_urlsafe(24)      # 192 bits of randomness → 2^192 possibilities
```

Guessing one is computationally impossible (there are more possibilities than atoms you could ever
enumerate). It also travels only in request bodies (JSON/form), not in the URL, so it doesn't end up in
logs or browser history.

### Where does the browser keep it?
In a plain JS variable: `let currentChatId = null;` in `api.js`. **Not** in `localStorage` or a cookie.

* Refresh → variable is gone → user must upload again. (Trade-off: simple and private, but not resumable.)
* If you wanted resumability you could store it in `sessionStorage`; the server session would still need to be alive.

## 5.5 Session lifecycle

```mermaid
stateDiagram-v2
    [*] --> Active: POST /upload succeeds<br/>(chat_id issued)
    Active --> Active: POST /chat<br/>(count + 1, seen = now)
    Active --> Full: count reaches 25
    Full --> [*]: user uploads a new PDF
    Active --> Deleted: POST /clear {chat_id}
    Active --> Deleted: new upload sends old chat_id
    Active --> Expired: idle > 2 hours
    Active --> Evicted: 200 sessions exist and this is the least recently used
    Active --> Lost: server restarts (RAM wiped)
    Deleted --> [*]
    Expired --> [*]
    Evicted --> [*]
    Lost --> [*]
```

| Event | What triggers it | Result for the user |
|---|---|---|
| **Clear index** | `/clear` with the chat's own `chat_id` | Chat gone, back to landing |
| **New PDF** | `/upload` sent with the old `chat_id` | Old chat deleted right away (frees RAM) |
| **Idle 2 h** | `_evict_locked()` or the lookup in `/chat` | Next question → "This chat has expired. Please upload your PDF again." |
| **200 sessions** | `create_session()` evicts the least recently used | The oldest idle user's chat disappears |
| **Server restart** | Process ends | All chats lost |

## 5.6 Clearing — and why it can't be abused

Old behaviour (broken): `POST /clear` with **no credentials** wiped the one global store → *anyone could
delete everyone's data*, and clearing reset your own 25-message quota → *a free quota bypass*.

New behaviour:

```python
@app.route("/clear", methods=["POST"])
@limiter.limit("30 per hour")
def clear_documents():
    data = request.get_json(silent=True)
    chat_id = data.get("chat_id") if isinstance(data, dict) else None
    drop_session(chat_id)                      # removes only that session; unknown id = no-op
    return jsonify({"message": "Session cleared"})
```

* Clearing needs the secret `chat_id`, so you can only clear **your own** chat.
* Always returns success, even for an unknown id → an attacker can't use it to probe which IDs exist.
* Clearing does **not** give a fresh quota: a new chat requires a new **upload**, which is limited to
  3 per day per IP.

## 5.7 The 25-message quota, precisely

```mermaid
flowchart TD
    A[/chat request/] --> B{session exists<br/>and not expired?}
    B -- no --> E1[404 expired]
    B -- yes --> C{count ≥ 25?}
    C -- yes --> E2[429 limit reached]
    C -- no --> D[count += 1<br/>under the lock]
    D --> F{Gemini succeeds?}
    F -- no --> G[count -= 1 — refund<br/>503 to user]
    F -- yes --> H[200 answer]
```

The refund matters: if Google is down, the user shouldn't lose a message for nothing.

## 5.8 The per-session cache

```python
cache_key = hashlib.sha256(f"{k}|{query.lower()}".encode()).hexdigest()
```

* The cache lives **inside the session**, so one user's answer can never be served to another.
  (The old cache was global and keyed by filename — two different `resume.pdf` files would share answers!)
* Capped at 50 entries; oldest dropped first.
* A cached answer still uses one of the 25 messages (simple and predictable).

## 5.9 What stays in memory per chat (rough size)

A typical 20-page PDF → ~60 chunks × ~1 KB ≈ 60 KB of text + a small sparse matrix ≈ **well under 1 MB**.
Worst case (150 pages, 2M chars) → a few tens of MB. With the cap of 200 sessions, worst-case memory is
bounded and predictable.

## 5.10 Quick Q&A

**Q: Can the viewer work after the server restarts?** Yes — it never needed the server. But the *chat* will
say the session expired.

**Q: Can two users see each other's PDF?** No: separate `RAGStore` objects, unguessable keys, no disk, no
shared cache.

**Q: What if I refresh?** The `chat_id` and the blob URL vanish together → back to the landing page.

**Q: Is anything written to disk?** No. (`backend/uploads/` is no longer used.)

**Q: Why not Redis/a database for sessions?** Not needed for a free, ephemeral tool. It would add cost and
a store of private data to protect. If you needed multiple server processes or restarts-without-loss, you'd
move sessions to Redis (with encryption and TTLs).

Next: [06 · Security →](06-security.md)
