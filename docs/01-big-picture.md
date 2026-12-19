# 1 · The Big Picture

## 1.1 What problem does this app solve?

You have a long PDF (a contract, a research paper, a resume, a textbook chapter). You don't want to read
all 80 pages to find *"What is the notice period?"*. You want to **ask the document a question in plain
English and get an answer — and see which page it came from**, so you can trust it.

That is PDFChat.

![Landing page](../screenshots/01-landing-hero.png)

## 1.2 Why can't we just paste the whole PDF into the AI?

Great question, and the answer is the reason RAG exists.

| Problem | Explanation |
|---|---|
| **Size limit** | An AI model can only read a limited amount of text at once (its *context window*). A 150-page PDF may not fit. |
| **Cost** | AI APIs charge per word sent. Sending 150 pages for every question is expensive. |
| **Speed** | More text = slower answer. |
| **Accuracy** | Hiding one relevant paragraph inside 100 pages of noise makes the model *worse*, not better. |

**Better idea:** first *search* the PDF for the 3–5 paragraphs most likely to contain the answer, and send
only those. That is **RAG**.

## 1.3 What is RAG? (Retrieval-Augmented Generation)

Break the name apart:

- **Retrieval** – look up the relevant pieces of information first.
- **Augmented** – add those pieces to the question you give the AI.
- **Generation** – the AI generates (writes) the answer.

An analogy: an **open-book exam**. The AI is the student. Without RAG it must answer from memory (and may
make things up). With RAG you let it flip to the right pages of the textbook first, *then* answer.

```mermaid
flowchart TD
    Q["❓ Question: What is the notice period?"] --> R["🔎 RETRIEVE<br/>search the PDF's chunks"]
    PDF["📄 Chunks of the PDF"] --> R
    R --> TOP["Top 5 most relevant chunks"]
    TOP --> A["➕ AUGMENT<br/>build a prompt: chunks + question"]
    Q --> A
    A --> G["✨ GENERATE<br/>Gemini writes the answer"]
    G --> ANS["✅ Answer + page numbers"]
```

## 1.4 The system design on one page

Three parties are involved: the **browser** (what the user sees), **our backend** (our server), and
**Google Gemini** (a third-party AI service we call over the internet).

```mermaid
flowchart TB
    subgraph Browser["🖥️ Browser (frontend/ — React)"]
        UI["Landing page · Chat · PDF viewer"]
        BLOB["The user's original PDF<br/>(blob: URL, only in the browser)"]
        API["api.js — talks to the backend"]
    end

    subgraph Server["🐍 Backend (backend/ — Flask)"]
        ROUTES["app.py<br/>/upload · /chat · /clear · /health"]
        LIMIT["Rate limiter<br/>+ daily model-call cap"]
        SESS["SESSIONS (a Python dict in RAM)<br/>chat_id → { RAGStore, counter, cache }"]
        RAG["rag_store.py<br/>parse · chunk · TF-IDF · search"]
    end

    GEM["✨ Google Gemini API<br/>(gemini-2.5-flash-lite)"]

    UI --> API
    API -- "HTTPS + JSON" --> ROUTES
    ROUTES --> LIMIT --> SESS
    SESS --> RAG
    ROUTES -- "prompt" --> GEM
    UI --- BLOB
```

Key design decisions (each is explained in detail later):

1. **Stateless-ish backend with in-memory sessions.** No database. The extracted text lives in RAM, per
   chat, and disappears when the session ends. → [doc 05](05-sessions-storage-privacy.md)
2. **The original PDF never stays on the server.** The viewer uses the copy in the user's own browser. → [doc 05](05-sessions-storage-privacy.md)
3. **Classic keyword search (TF-IDF), not AI embeddings.** Free, instant, no extra API. → [doc 03](03-rag-chunking-and-search.md)
4. **Every upload is its own isolated chat.** Users can never see each other's documents. → [doc 06](06-security.md)
5. **The frontend is a single-page app** that switches between *landing → processing → chat* without reloading. → [doc 07](07-frontend-architecture.md)

## 1.5 The user journey (what the user sees)

| Step | Screen | What happens behind the scenes |
|---|---|---|
| 1 | **Landing page** – drop a PDF (or drag the sample resume onto the dropzone) | Browser checks it's a PDF and ≤ 10 MB |
| 2 | **Processing screen** ("Reading your document… Indexing every passage…") | `POST /upload` — backend extracts text, chunks, indexes, returns a `chat_id` |
| 3 | **Chat screen** – ask questions | `POST /chat` for each question |
| 4 | Click a **page chip** under an answer (`resume.pdf · p.2`) | PDF viewer scrolls to that page |
| 5 | **New PDF** / **Clear index** | Backend deletes that chat session; UI returns to landing |

![Processing screen](../screenshots/04-processing.png)
![Chat with the PDF side by side](../screenshots/06-chat-split.png)

> The screenshots use the built-in **mock backend** (`npm run dev:mock`), so the answer text is a
> placeholder. With the real backend, Gemini writes the answer.

## 1.6 Tech stack — and *why* each piece

### Backend

| Tool | What it is | Why it was chosen |
|---|---|---|
| **Python 3** | Programming language | Best ecosystem for text/ML work |
| **Flask** | Tiny web framework | We only need ~5 endpoints; Flask is simple and readable |
| **flask-cors** | Adds CORS headers | Lets *only our frontend's website* call the API (explained in doc 06) |
| **flask-limiter** | Rate limiting | Stops one person spamming uploads/questions |
| **pypdf** | Reads PDFs | Pure Python, extracts text per page |
| **scikit-learn** | ML library | Gives us `TfidfVectorizer` and `cosine_similarity` for retrieval |
| **numpy** | Number arrays | Needed by scikit-learn; used to sort similarity scores |
| **google-genai** | Google's official SDK | Calls Gemini |
| **python-magic** | Detects real file type | Checks that an upload really *is* a PDF, not an `.exe` renamed |
| **python-dotenv** | Reads `.env` | Keeps the API key out of the code |
| **gunicorn** | Production web server | Flask's built-in server is for development only |

### Frontend

| Tool | What it is | Why it was chosen |
|---|---|---|
| **React 18** | UI library | Build the UI from reusable components; re-renders when state changes |
| **Vite** | Build tool / dev server | Starts instantly, hot-reloads, produces optimised bundles |
| **Tailwind CSS** | Utility-first CSS | Style directly in JSX (`className="rounded-full bg-white"`) |
| **Framer Motion** | Animation library | All the springy / blur / morph animations |
| **Lenis** | Smooth scrolling | Buttery wheel scroll on capable devices |
| **pdfjs-dist** | Mozilla's PDF renderer | Draws PDF pages on `<canvas>` (used on mobile) |
| **lucide-react** | Icon set | Consistent icons |

### Why Gemini `gemini-2.5-flash-lite`?
It is Google's fastest, cheapest model tier — plenty for "read these 5 paragraphs and answer". The model
name lives in one constant (`MODEL` in `app.py`) so it is a one-line change.

## 1.7 What is deliberately *not* here (and why)

| Missing | Reason |
|---|---|
| Database | Not needed: nothing must survive a restart. Less to secure, nothing to leak. |
| User accounts / login | Free, anonymous tool. Abuse is controlled with rate limits instead. |
| Vector embeddings | TF-IDF is free and good enough for a first version. See doc 03 for the trade-off. |
| OCR (scanned PDFs) | Scans have no text layer; pypdf returns nothing. We reject them with a clear message. |

Next: [02 · Request flow →](02-request-flow.md)
