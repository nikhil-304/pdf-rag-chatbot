# 7 · Frontend Architecture

![Landing page](../screenshots/01-landing-hero.png)

## 7.1 What is a "single-page app" (SPA)?

Old websites: every click loads a brand-new HTML page from the server.
**SPA:** the browser loads *one* HTML page and one JavaScript bundle. After that, JavaScript redraws the
screen itself — instant transitions, animations between screens, no reloads. Our app is an SPA built with
**React**.

```mermaid
flowchart LR
    I["index.html<br/>(<div id='root'>)"] --> M["main.jsx<br/>starts React"]
    M --> EB["ErrorBoundary"]
    EB --> APP["App.jsx<br/>(the 'brain')"]
    APP -->|"phase = landing / ingesting"| LP["LandingPage"]
    APP -->|"phase = ingesting"| IO["IngestOverlay"]
    APP -->|"phase = chat"| CI["ChatInterface (lazy-loaded)"]
```

## 7.2 React in five minutes (just what you need)

* **Component** = a function that returns UI: `function Header() { return <header>…</header> }`
* **JSX** = HTML-looking syntax inside JavaScript.
* **Props** = inputs to a component: `<ChatBox messages={messages} />`.
* **State** = data a component remembers; changing it re-renders the UI:
  ```js
  const [phase, setPhase] = useState("landing");   // read: phase, change: setPhase("chat")
  ```
* **Effect** (`useEffect`) = "run this code after rendering / when X changes" (timers, event listeners,
  fetching). The function it returns is the **cleanup**.
* **Ref** (`useRef`) = a box that survives re-renders *without* causing one; also points at DOM elements.

## 7.3 The app's state machine (`App.jsx`)

The whole app is driven by one variable:

```mermaid
stateDiagram-v2
    [*] --> landing
    landing --> ingesting: user chooses/drops a valid PDF
    ingesting --> chat: upload OK AND 3-second timer done
    ingesting --> landing: upload failed (toast shows the error)
    chat --> landing: New PDF / Clear index
```

State held in `App`:

| State | Meaning |
|---|---|
| `phase` | which screen: `"landing" \| "ingesting" \| "chat"` |
| `messages` | the chat history: `{id, role: "You"/"Assistant"/"System", text, sources?, tone?}` |
| `uploadedFile` | the `File` object the user picked |
| `pdfUrl` | the `blob:` URL used by the viewer |
| `error` | message shown in the landing-page toast |
| `layout` | `"focus"` or `"split"` (saved in `localStorage`) |

### The upload handler, annotated

```js
const startUpload = useCallback(async (file) => {
  setUploadedFile(file);
  setPhase("ingesting");
  loadChat();                                   // start downloading the chat code in the background
  try {
    const [res] = await Promise.all([uploadPdf(file, true), sleep(3000)]);
    revokeUrl();                                // free any previous blob URL
    urlRef.current = URL.createObjectURL(file);
    setPdfUrl(urlRef.current);
    setMessages([{ id: nextId++, role: "System", text: `Indexed ${res.filename || file.name}.` }]);
    setPhase("chat");
  } catch (err) {
    setError(err.message === "upload failed" ? "Upload failed. Is the backend running?" : err.message || "Upload failed.");
    setPhase("landing");
  }
}, []);
```

### Lazy loading (a performance feature)
```js
const loadChat = () => import("./components/ChatInterface");
const ChatInterface = lazy(loadChat);
```
`ChatInterface` imports **pdf.js** (~500 kB). A visitor who only reads the landing page shouldn't download
it. `lazy()` splits it into a separate file fetched on demand; `loadChat()` is called as soon as the upload
starts, so it's ready when the processing animation ends. `<Suspense>` wraps it as a required safety net.

## 7.4 Talking to the backend — `api.js` and `config.js`

```js
// config.js
const config = {
  development: { API_BASE: import.meta.env.VITE_API_BASE || "http://127.0.0.1:5000", MAX_FILE_SIZE: 10 * 1024 * 1024, … },
  production:  { API_BASE: import.meta.env.VITE_API_BASE || "https://…onrender.com",  MAX_FILE_SIZE: 10 * 1024 * 1024, … },
};
export default config[import.meta.env.MODE || "development"];
```

`import.meta.env.MODE` is `development` under `npm run dev` and `production` under `npm run build`.
`VITE_`-prefixed variables from `.env.local` are baked into the bundle at build time (⇒ public!).

`api.js` exports four functions and holds the single piece of session state:

| Function | Backend call | Notes |
|---|---|---|
| `uploadPdf(file)` | `POST /upload` | Saves `currentChatId` from the reply; sends the previous id so the server frees it |
| `askQuestion(query, k)` | `POST /chat` | Sends `{query, k, chat_id}` |
| `clearDocuments()` | `POST /clear` | Sends `{chat_id}`, then forgets it |
| `getStatus()` | `GET /status` | Rarely used |

Each starts with `if (mock.isMock()) return mock.…` — that's **mock mode** (below).

### Mock mode and the `/demo` page
`mockApi.js` is a fake backend inside the browser. Enable with `npm run dev:mock`, `?mock=1`, or by visiting **`/demo`**
(the public demo: the same UI, scripted keyword-based answers, zero network calls to the API). It returns
canned answers after a delay, so you can work on the UI without Python or a Gemini key. All screenshots in
this repo were produced with it.

## 7.5 The chat screen

```mermaid
flowchart TB
    CI["ChatInterface<br/>layout, page, split %, drawer"] --> H["Header (ChatBar)<br/>file chip · Split/Focus · New PDF · Clear index"]
    CI --> CB["ChatBox<br/>messages, composer, sources"]
    CI --> PV["HybridPdfViewer<br/>iframe (desktop) / pdf.js canvases (mobile)"]
    CB -- "onCite(page)" --> CI
    CI -- "page" --> PV
```

Two layouts:

| Layout | Look | Notes |
|---|---|---|
| **Focus** (default) | Chat full width; the PDF slides in as a **drawer** from the right when you click a page chip or the file chip | ![focus](../screenshots/05-chat-focus.png) |
| **Split** | Chat left, PDF right, with a **draggable divider** (30–68%), and a button to flip sides | ![split](../screenshots/06-chat-split.png) |

How the citation link works end to end:

```js
// ChatBox → SourceChip
onClick={() => onCite?.(Number(s.page) || 1)}

// ChatInterface
const cite = (p) => { setPage(p); if (focus) setDrawer(true); else setTab("doc"); };

// HybridPdfViewer (desktop)
<iframe key={page} src={`${pdfUrl}#page=${page}&view=FitH&toolbar=0&navpanes=0`} />
```

The **resizable divider** uses pointer events: on `pointerdown` set `dragging`, on `pointermove` compute
`x / width * 100` and clamp it to 30–68 %.

## 7.6 Styling system

* **Tailwind** — utility classes in JSX: `className="rounded-full bg-white px-4 py-2 shadow-…"`.
* **Design tokens** in `index.css` as CSS variables: `--ink`, `--sky`, `--tomato`, `--mint`, `--sun`,
  `--lilac`… mapped in `tailwind.config.js`, so `bg-sky/10` or `text-ink` work with opacity.
* **Custom classes** in `index.css`: `.btn`, `.pill`, `.dropzone`, `.bubble-me`, `.prose-chat`,
  `.stage-sky|sun|mint…` (pastel gradient backdrops), `.display` (heading type).
* **Font:** Inter (variable) from Google Fonts, with Noto fallbacks for other scripts.

## 7.7 Animation system

| Technique | Where | Why |
|---|---|---|
| **Framer Motion** `initial / animate / exit` | most UI | Declarative: describe start and end, it interpolates |
| `whileInView` | Bento cards, headings | Animate when scrolled into view (once) |
| `layoutId` / `layout` | upload icon morph, header morph | Smoothly moves an element between two places |
| **Web Animations API** (`el.animate`) | `FlowStream` (the PDFs and chat bubbles flying around the dropzone) | Runs on the compositor (GPU), no React re-render per frame |
| CSS keyframes | blink, shimmer, typing dots | Cheapest possible |
| **Lenis** | whole-page scroll | Eased wheel scrolling (disabled on Firefox / weak hardware) |

`prefers-reduced-motion` is respected: users who ask their OS for less motion get none of the looping
animations and no Lenis.

## 7.8 Error handling in the UI

* `ErrorBoundary.jsx` — a class component; if any component crashes while rendering it shows a friendly
  screen instead of a blank page.
* Upload errors → `Toast` on the landing page (auto-hides after 6 s).
* Chat errors → a red "System" line inside the conversation (`tone: "error"`).

## 7.9 Accessibility touches

`role="status"` + `aria-live="polite"` on the "Thinking…" line, `aria-label`s on icon buttons, visible focus
ring (`:focus-visible`), keyboard shortcuts: `/` focuses the composer, `Enter` sends, `Shift+Enter` newline,
`Esc` closes the PDF drawer.

Next: [08 · Every frontend file →](08-frontend-files.md)
