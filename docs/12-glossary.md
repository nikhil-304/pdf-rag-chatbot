# 12 · Glossary (plain English)

| Term | Meaning |
|---|---|
| **API** | A set of URLs a program can call to get/do things. Our backend is an API. |
| **Endpoint / route** | One URL of an API, e.g. `POST /chat`. |
| **HTTP method** | `GET` = read, `POST` = send data. |
| **Status code** | A number summarising the result: `200` OK, `400` bad request, `404` not found, `413` too large, `429` too many requests, `500` server bug, `502/503` upstream problem. |
| **JSON** | Text format for data: `{"a": 1, "list": [1,2]}`. |
| **Frontend / backend** | What runs in the browser / what runs on the server. |
| **SPA** | Single-page app: one page, JavaScript swaps screens. |
| **Component (React)** | A reusable piece of UI written as a function. |
| **State / props / effect** | Remembered data / inputs to a component / code that runs after rendering. |
| **Bundle / chunk (build)** | The JavaScript files Vite produces. Not to be confused with text chunks below. |
| **Code splitting / lazy loading** | Downloading part of the code only when needed. |
| **Mock** | A fake stand-in (our `mockApi.js`) used instead of the real backend. |
| **PDF** | A page-description format; text isn't stored as sentences, so extraction is needed. |
| **pypdf** | Python library that extracts text from PDFs. |
| **OCR** | Reading text out of pictures. Needed for scanned PDFs; we don't do it. |
| **Chunk** | A small piece of a document's text (here 1000 characters). |
| **Overlap** | Shared text between neighbouring chunks, so sentences aren't cut apart. |
| **Index** | A structure built ahead of time so searching is fast. |
| **Vector** | A list of numbers representing something (here, a chunk or a question). |
| **TF-IDF** | A score: word frequency in a chunk × rarity across chunks. |
| **Stop words** | Filler words (the, is, of) ignored during search. |
| **Cosine similarity** | How alike two vectors are by angle: 1 = same direction, 0 = unrelated. |
| **Embedding** | A vector produced by an AI model that captures *meaning*; the alternative to TF-IDF. |
| **RAG** | Retrieval-Augmented Generation: search first, then let the AI answer using what was found. |
| **LLM** | Large language model (Gemini). |
| **Prompt** | The text we send to the LLM. |
| **System instruction** | Standing rules for the LLM, separate from the user's text. |
| **Context window** | How much text an LLM can read at once. |
| **Hallucination** | The LLM confidently stating something untrue. |
| **Prompt injection** | Malicious text trying to give the LLM new orders. |
| **Temperature** | LLM randomness: low = focused, high = creative. |
| **Token** | A word-piece; LLM usage is measured/charged in tokens. |
| **Session** | The server's memory of one chat (here: an entry in a Python dict). |
| **`chat_id`** | The random secret that identifies a session. A bearer token. |
| **Bearer token** | Whoever holds it can use it, like a key. |
| **TTL** | Time to live: how long something is kept before expiring. |
| **LRU eviction** | Remove the least recently used item when full. |
| **Cache** | Saved results to avoid repeating work. |
| **Rate limiting** | Capping how many requests someone can make in a time window. |
| **CORS** | Browser rule on which websites may call which APIs. |
| **CSP** | Content-Security-Policy: a header telling the browser which scripts/resources are allowed. |
| **HSTS** | Header telling browsers to always use HTTPS for a site. |
| **XSS** | Cross-site scripting: injecting script into a page. |
| **RCE** | Remote code execution: an attacker running code on your server. |
| **Path traversal** | Tricking a server into reading/writing outside its folder using `../`. |
| **Reverse proxy** | A server (nginx, ngrok, Render) in front of yours that forwards requests. |
| **Thread / lock** | Parallel flow of work in one process / a rule that lets only one thread touch shared data at a time. |
| **Gunicorn** | A production Python web server. |
| **Environment variable** | A setting passed to a program from outside its code, e.g. `GEMINI_API_KEY`. |
| **Blob URL** | A temporary `blob:` address pointing to a file in the browser's memory. |
| **Compositor / GPU layer** | The part of the browser that stacks pre-drawn layers; moving a layer is nearly free. |
| **Paint / layout / composite** | The three costly-to-cheap stages of drawing a frame. |
| **`backdrop-filter`** | CSS effect that blurs whatever is *behind* an element; expensive. |
| **IntersectionObserver** | Browser API that reports when an element enters/leaves the screen. |
| **Lenis** | A library that replaces native scrolling with JS-eased scrolling. |
| **Framer Motion** | React animation library. |
| **Tailwind** | CSS framework of small utility classes. |
| **Vite** | Frontend dev server and bundler. |
| **Portal** | A React feature to render a component elsewhere in the DOM (used by `Toast`). |
