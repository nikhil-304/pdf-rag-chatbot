# 11 · Interview Prep

## 11.1 The 30-second pitch

> "PDFChat lets you upload a PDF and ask questions about it in plain English; every answer comes with page
> citations you can click to jump to the source. It's a **RAG** system: Flask backend, pypdf for
> extraction, the text is chunked and indexed with **TF-IDF**, the top chunks for each question are
> retrieved by cosine similarity and sent to **Gemini** to write the answer. The frontend is React + Vite +
> Tailwind + Framer Motion. I designed it so each upload is an **isolated in-memory session** — the server
> never stores the file — and I hardened it against abuse with rate limits, a global spend cap, strict
> validation and prompt-injection mitigations. I also profiled and optimised the frontend so it's smooth on
> Firefox and low-end machines."

## 11.2 The 2-minute architecture walk-through

1. **Browser → `POST /upload`** with the file.
2. Flask validates (size, extension, `%PDF-` + libmagic), parses with pypdf (page by page), **chunks** text
   (1000 chars / 200 overlap, never crossing pages), fits a **TF-IDF** matrix.
3. It stores `{RAGStore, counter, cache}` in a dict keyed by a **192-bit random `chat_id`** and returns the id.
   Raw bytes are discarded.
4. **Browser → `POST /chat`** `{query, chat_id}`. Server checks the session, takes a quota slot (25 max),
   **retrieves** top-k chunks by cosine similarity, builds a tagged prompt with a system instruction, calls
   **Gemini**, caches, and returns `{answer, sources[{page}]}`.
5. The UI types the answer out, renders safe markdown, and shows page chips; clicking one scrolls the
   viewer — which displays the user's **own local copy** (a `blob:` URL) — to that page.
6. `/clear` or a new upload deletes just that session; idle sessions expire after 2 hours.

## 11.3 Likely questions — with strong answers

### RAG & AI

**What is RAG and why use it instead of fine-tuning or pasting the document?**
RAG retrieves relevant passages at question time and gives them to the LLM. Pasting the whole PDF hits context limits, costs more, is slower and dilutes accuracy. Fine-tuning bakes knowledge into weights — expensive, slow to update, and bad at citing sources. RAG is cheap, updatable per document and enables citations.

**How do you chunk, and why those numbers?**
1000 characters (~a long paragraph) with 200 overlap. Small enough to be precise, big enough to hold a complete thought; overlap prevents answers being cut across a boundary. Chunks never cross pages, so every chunk has an exact page number for citations. It's tunable; the best values depend on the documents.

**Why TF-IDF instead of embeddings?**
Free, instant, no extra API or vector DB, and strong for exact terms (names, numbers, clause IDs). Weakness: no semantic understanding (synonyms). Next step is hybrid search: BM25/TF-IDF + embeddings, merged (e.g. reciprocal rank fusion), maybe a reranker.

**Explain TF-IDF and cosine similarity.**
TF = how often a word appears in a chunk; IDF = how rare it is across chunks (log scale), so common words count less. Multiply → each chunk becomes a sparse vector. Cosine similarity = the cosine of the angle between the question vector and a chunk vector (1 = same direction, 0 = no overlap); length-independent, so long chunks aren't unfairly favoured.

**How do you reduce hallucinations?**
Ground the model: system instruction "answer only from the excerpts, say so if missing", low temperature (0.3), and show citations so users can verify. Retrieval quality is the real limiter.

**What happens if retrieval finds nothing?**
Fall back to the first 3 chunks as context, and the model says the excerpts don't contain the answer.

**How do you make sure citations are honest?**
Retrieval only proposes candidates. The model returns structured JSON (`answer` + `used_excerpts`) and we cite only the excerpts it reports using, validated against the valid range. Greetings, questions about the assistant and unanswerable questions yield no citations. If the JSON is malformed we cite nothing rather than guess.

**Who does the assistant say it is?**
The system prompt gives it an identity: PDFChat's assistant, created by the project's author, powered by Google's Gemini (configurable via `ASSISTANT_NAME` / `CREATOR_NAME`). It must not claim to be human or invent details.

**What is prompt injection and what did you do?**
Untrusted text (the PDF) trying to override instructions. Mitigations: rules in a system instruction, document text fenced in tags and declared untrusted, delimiter tags stripped from the document, no tools/secrets available to the model, and — most importantly — per-user isolation so the blast radius is only the uploader's own session.

**Why `temperature=0.3`, `max_output_tokens=2048`?**
Low temperature for factual, consistent answers; token cap bounds cost and latency.

**How would you evaluate answer quality?**
Build a small set of (document, question, expected answer/page) triples; measure retrieval hit-rate@k (does the right page appear in the top-k?) and answer correctness (human or LLM-judge). Track both when changing chunk size or retrieval method.

### Backend & system design

**Why in-memory sessions and no database?**
Data is ephemeral by design — nothing needs to survive a restart, and *not* persisting private documents removes a whole class of risk. Trade-off: restarts end chats, and it only runs on one process.

**How would you scale it?**
Move sessions and rate-limit counters to Redis (TTL = session expiry); store the index there or rebuild it; run multiple stateless gunicorn workers behind a load balancer; add a queue for heavy PDF parsing; add an embedding index (pgvector / Qdrant) if you outgrow TF-IDF; add accounts for per-user quotas.

**Why is it only one gunicorn worker?**
State lives in process memory; multiple workers would each have different `SESSIONS`.

**Why a lock?**
Threads share `SESSIONS` and counters. Without `threading.Lock`, two simultaneous requests can both pass the quota check. We hold the lock for short dict operations only, never during the Gemini call.

**How do you stop one user from using up all the quota?**
Per-IP rate limits (3 uploads/day, 10 questions/min), per-chat 25-message cap, 200-session cap with LRU eviction, and a global daily model-call cap.

**Why return 404 vs 429 vs 503 vs 502?**
404 = unknown/expired chat; 429 = you hit a limit; 503 = upstream (Gemini) or daily capacity unavailable; 502 = upstream returned something unusable (empty).

**What's idempotent here?**
`/clear` — calling it twice is harmless; unknown ids still return success (no information leak).

**How do you handle a slow Gemini?**
45 s client timeout, a clean 503, and refund the user's message.

**Why does the file go through `io.BytesIO`?**
pypdf needs a file-like object; `BytesIO` provides one in memory, so nothing touches disk.

### Security

**Biggest flaw you found?** A single global document store — any visitor could query or wipe anyone's PDF. Fixed by per-session isolation with unguessable tokens.

**How is `chat_id` secure?** `secrets.token_urlsafe(24)` = 192 bits from the OS CSPRNG; format-validated; sent in the body not the URL; rate-limited lookups.

**What's CORS and does it protect your API?** It tells *browsers* which sites may read responses. It doesn't stop `curl`, so rate limits, validation and capability tokens are needed too.

**Why is Flask debug mode dangerous?** Interactive debugger = code execution.

**Is the PDF sent to Google?** Yes — the retrieved excerpts, to generate each answer. The server doesn't store it, but a privacy notice should say that.

### Frontend

**Why React + Vite?** Component model for a complex animated UI; Vite gives instant dev start and optimised builds with code splitting.

**How does the app switch screens?** One `phase` state (`landing → ingesting → chat`) in `App.jsx`; Framer Motion animates transitions.

**How do page citations work?** Server chunk metadata has the page number → response `sources[].page` → chip → `onCite(page)` → `ChatInterface` state → iframe `#page=N` (desktop) or `scrollIntoView` on pdf.js canvases (mobile).

**Why `lazy()`/code splitting?** pdf.js is ~500 kB; the landing page doesn't need it.

**What caused the Firefox stutter?** Mostly JS smooth-scroll (Lenis) fighting native scroll and `backdrop-filter` re-blurring each frame; plus leftover `blur(0px)` layers, big blurred animated layers, unthrottled scroll handlers, and off-screen timers. See [doc 09](09-performance.md).

**How do you prevent XSS from AI output?** The markdown renderer produces React elements — no `innerHTML`.

**Why does the viewer still work after the server forgot the PDF?** It uses a `blob:` URL created from the user's own `File`.

## 11.4 Honest limitations (say these before they ask)

* **Scanned/image PDFs** — no OCR.
* **TF-IDF** — misses synonyms; no reranking.
* **No conversation memory** — each question is answered independently (follow-ups like "what about the second one?" don't know the previous turn). *Easy upgrade: send the last few Q&A pairs.*
* **Single process, RAM sessions** — restarts lose chats; no horizontal scaling yet.
* **IP-based abuse control** — beatable with many IPs.
* **Chat lost on refresh** — by design (privacy), but not user-friendly.
* **Excerpts go to Google.**
* **Tables/columns** — pypdf text extraction can scramble multi-column layouts and tables.
* **Dead code** in the frontend: `CyclingWord`, `ProductWindow`, `Sticker` aren't used.
* **No automated test suite** committed; backend was verified with ad-hoc tests.

## 11.5 Upgrade roadmap (great "what would you do next?" answer)

1. Conversation memory (last N turns in the prompt).
2. Hybrid retrieval (BM25 + embeddings) and a reranker; evaluate with a small labelled set.
3. OCR fallback (Tesseract or a cloud OCR) for scans.
4. Streaming answers (Server-Sent Events) instead of "wait, then type out".
5. Redis for sessions/limits → multi-instance.
6. Accounts + per-user quotas; CAPTCHA on upload.
7. Real test suite (pytest for API & `RAGStore`, Playwright for the UI) + CI with `pip-audit` / `npm audit`.
8. Highlight the exact cited passage inside the PDF (needs text-layer coordinates).
9. Multi-document chats.

## 11.6 Numbers worth memorising

| Fact | Value |
|---|---|
| Max upload | 10 MB |
| Max pages | 150 |
| Max extracted characters | 2,000,000 |
| Chunk size / overlap | 1000 / 200 chars |
| TF-IDF features | 15,000 max, English stop-words removed |
| Retrieved chunks (default `k`) | 5 (clamped 1–10) |
| Messages per chat | 25 |
| Query length | 2000 chars |
| Upload rate limit | 3/day, 2/min per IP |
| Chat rate limit | 10/min per IP |
| Session idle expiry | 2 hours |
| Max concurrent sessions | 200 |
| Daily Gemini cap | 3000 calls |
| Model | `gemini-2.5-flash-lite`, temperature 0.3, ≤ 2048 output tokens |
| `chat_id` | 192-bit random, URL-safe |

Next: [12 · Glossary →](12-glossary.md)
