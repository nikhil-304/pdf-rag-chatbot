# 8 · Every Frontend File, Explained

Everything is under `frontend/`. Legend: ✅ used · 💤 present but currently not imported anywhere (dead code
you can delete or reuse — a good thing to know in an interview rather than be surprised by).

## 8.1 Project/config files

| File | Purpose |
|---|---|
| `package.json` | Dependencies + scripts: `dev` (Vite dev server), `dev:mock` (dev with fake backend), `build`, `preview` |
| `vite.config.js` | Dev server on port 3000, `allowedHosts` for ngrok, and **build splitting**: `react` and `framer-motion` become their own cached chunks; target `es2020` |
| `postcss.config.js` | Runs Tailwind and Autoprefixer over the CSS |
| `tailwind.config.js` | Tells Tailwind which files to scan, maps colour tokens (`bg`, `ink`, `sky`, `tomato`…) to CSS variables, sets Inter as the sans font |
| `index.html` | The only HTML file: title, meta description, Google Fonts, `<div id="root">`, loads `/src/main.jsx` |
| `.env.template` | Example env file. Copy to `.env.local`. Only `VITE_API_BASE` is required |
| `.env.production` | Backend URL used by `npm run build` |
| `public/favicon.svg` | Tab icon |
| `public/resume.pdf` | The **sample resume** that visitors can drag into the dropzone |

### The original UI: `legacy/` and `public/old/`

| Path | Purpose |
|---|---|
| `legacy/src/…`, `legacy/index.html` | The original 2025 UI, extracted unchanged from the early commits (`HeroSection`, `FeatureStats`, `AuthorSection`, simple chat + iframe viewer) |
| `legacy/src/api.js` | The only logic change: remembers the `chat_id` and sends it with `/chat` and `/clear` (needed by the session-based backend), and shows the backend's `error` text |
| `legacy/src/config.js` | Picks the API URL at runtime from `window.location.hostname` |
| `legacy/vite.config.js`, `postcss.config.js`, `tailwind.config.js` | Build it with `base: "/old/"` into `public/old`, reusing the main `node_modules`. The Tailwind config path is absolute because the build runs from `frontend/` (otherwise it would pick up the *new* app's config and produce an unstyled page) |
| `public/old/` | The built output, committed so `/old` works without an extra build step; regenerate with `npm run build:legacy` |

## 8.2 `src/` — the core

| File | What it does |
|---|---|
| **`main.jsx`** | Entry point. Imports `perf.js`, starts **Lenis** smooth scroll (only on capable, non-Firefox devices), then renders `<App/>` inside `<ErrorBoundary>` and `<React.StrictMode>` |
| **`App.jsx`** | The brain: `phase`, `messages`, upload/clear handlers, lazy-loads `ChatInterface`, renders the ingest overlay. Also has a *temporary* `?preview=ingest` route to preview the processing screen |
| **`api.js`** | The only file that calls `fetch`. Holds `currentChatId`. Falls back to mock functions when mock mode is on |
| **`config.js`** | API base URL and file-size limit per environment |
| **`mockApi.js`** | Fake backend: powers `/demo`, `?mock=1` and `npm run dev:mock`. `isDemo()` detects the `/demo` path; answers are scripted by keyword |
| **`perf.js`** | Detects Firefox / weak hardware and adds `ff` / `lite` classes to `<html>` so CSS can use cheaper effects ([doc 09](09-performance.md)) |
| **`ads.js`** | Data + helpers for the optional sponsored card and the tip jar (all off by default). Matches an ad to a question **locally** — nothing about the PDF is sent anywhere |
| **`index.css`** | Tailwind layers, design tokens, global component classes, keyframes, and the performance layer at the bottom |

## 8.3 `src/components/` — grouped by screen

### Landing page (what visitors see first)

| File | Role |
|---|---|
| ✅ `LandingPage.jsx` | Composes the page: header, hero, upload, features, footer. Owns **page-wide drag-and-drop** (window `dragenter/over/leave/drop` listeners + a depth counter so nested elements don't flicker the overlay). Contains `validate(file)` (PDF? ≤ 10 MB?) |
| ✅ `Header.jsx` | Two headers in one file. **`LandingNav`**: top bar that, on desktop, *morphs into a floating "Upload PDF" capsule docked at the bottom* when you scroll, and lifts above the footer. **`ChatBar`**: in the chat screen — file chip, Split/Focus switch, New PDF, Clear index (double-click to confirm) |
| ✅ `MorphingChatWord.jsx` | The red tilted "Chat" bubble in the headline |
| 💤 `CyclingWord.jsx` | An alternative headline word that cycles "anything" through 33 languages with proper per-script fonts |
| ✅ `DraggableResumePdf.jsx` | The 3D-looking PDF card next to "PDFs" that you can **drag into the dropzone** (or tap) to chat with the sample resume. Uses Framer's `drag`; checks `getBoundingClientRect()` of the drop zone on drag end; `fetch("/resume.pdf")` → `Blob` → `File` → upload |
| ✅ `FlowStream.jsx` | The swarm of PDFs flying into the tray and chat bubbles flying out. Positions are **pre-computed** with a seeded random generator and a collision-free layout search; each item is animated with `el.animate()` keyframes (GPU). Paused when off-screen |
| ✅ `PdfUpload.jsx` | The dropzone card. Choose file → confirm card → "Start chatting". Spotlight follows the pointer (CSS variables `--mx/--my`). Shares a `layoutId` with the processing screen for the morph |
| ✅ `BentoGrid.jsx` | The "Features" and "How it works" sections: a masonry of animated demo tiles (`ChatStage`, `RetrievalStage`, `CitationStage`, `SplitStage`, `PipelineStage`, `DropStage`). Each demo loop only runs while visible (`useInView`) |
| ✅ `CreatorSpotlight.jsx` | "Maker" section with a pointer-following spotlight (`useSpring`) and social links |
| ✅ `Footer.jsx` | Giant wordmark with a 3D PDF, a typewriter "who built this?" bar, links, socials |
| ✅ `Mascots.jsx` | Small decorative SVGs: `Spark`, `Heart` (💤 `Sticker`, a draggable parallax sticker, is unused) |
| ✅ `BrandIcons.jsx` | LinkedIn / GitHub / X logos as SVG (Font Awesome Free, CC BY 4.0) |
| 💤 `ProductWindow.jsx` | A fake "app window" with a report page that highlights a cited sentence — an earlier hero demo |

### Upload & processing

| File | Role |
|---|---|
| ✅ `Overlays.jsx` | `DropOverlay` (full-screen dashed frame while dragging a file), `Toast` (error popup rendered into `document.body` through a **portal** so no parent's `transform`/`overflow` can break its position), and re-exports `IngestOverlay` |
| ✅ `IngestLoader.jsx` | The full-screen "Reading your document → Indexing every passage → Ready to chat" animation: ambient colour waves top & bottom, orbiting arcs, three stage icons (page scan / equaliser / checkmark), word-by-word headline, file-name chip (long names are shortened in the middle: `formatFileName`) |

### Chat screen

| File | Role |
|---|---|
| ✅ `ChatInterface.jsx` | Layout manager: focus vs split, resizable divider, mobile tabs, PDF drawer, flip sides, current `page` |
| ✅ `ChatBox.jsx` | The conversation. Pieces: `Markdown` (tiny safe renderer), `Typed` (word-by-word reveal), `Thinking` (rotating status text), `Welcome` (starter prompts), `SourceChip` (clickable page citations), `Answer`, the composer (auto-growing textarea). Sends questions via `askQuestion` |
| ✅ `HybridPdfViewer.jsx` | PDF display. Desktop: `<iframe>` at `#page=N`. Mobile (`max-width: 767px` or touch): **pdf.js** renders every page to a `<canvas>` (capped at devicePixelRatio 2) and scrolls to the cited page |
| ✅ `LayoutPicker.jsx` | A first-run chooser (Split vs Focus) with animated previews. Only appears if no layout is chosen; since `App` defaults to *focus*, you normally won't see it |
| ✅ `MakerCard.jsx` | The quiet "Built by Nikhil · open to work" strip under the **latest** answer; dismissible |
| ✅ `AdCard.jsx` | Optional sponsored card (off by default; always labelled **Ad**) |
| ✅ `TipJar.jsx` | "Support the project" row; hidden until `VITE_TIP_URL` / `VITE_UPI_ID` are set |

### Shared

| File | Role |
|---|---|
| ✅ `ui.jsx` | Shared bits: `AUTHOR` info, `spring` / `ease` presets, `useInView` hook, `formatBytes`, `Logo`, `Wordmark`, `Kbd`, `scrollState`, `scrollToHash()` (smooth scroll to `#features` etc.) |
| ✅ `ErrorBoundary.jsx` | Catches render crashes and shows a friendly fallback |

## 8.4 Two small hooks worth understanding

### `useInView` (`ui.jsx`)

```js
export function useInView(ref, margin = "0px") {
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { rootMargin: margin });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, margin]);
  return inView;
}
```

`IntersectionObserver` tells you when an element enters/leaves the screen *without* polling scroll
events. Every looping animation uses this to **sleep when off-screen** — this is a major performance
saver.

### The Markdown renderer (`ChatBox.jsx`)

```js
function inline(text) {
  const re = /(\*\*[^*]+\*\*|`[^`]+`)/g;       // find **bold** and `code`
  …
  out.push(t.startsWith("**") ? <strong key={k++}>{t.slice(2, -2)}</strong> : <code key={k++}>{t.slice(1, -1)}</code>);
}
```

It returns **React elements**, never an HTML string — so the AI (or a malicious PDF steering the AI) can't
inject `<script>` or `<img onerror=…>`. Safe by construction.

## 8.5 Which file do I change to…?

| I want to… | Edit |
|---|---|
| Change the max upload size | `config.js` (frontend) **and** `MAX_UPLOAD_SIZE` env var (backend) |
| Change the starter questions | `SUGGESTIONS` in `ChatBox.jsx` |
| Change the loading messages | `PHASES` in `ChatBox.jsx` (thinking), `STAGES` in `IngestLoader.jsx` (processing) |
| Change colours | CSS variables at the top of `index.css` |
| Change your name/socials | `AUTHOR` in `ui.jsx` |
| Show the tip jar | `VITE_TIP_URL` / `VITE_UPI_ID` in `.env.local` |
| Replace the sample resume | `public/resume.pdf` |
| Point at another backend | `VITE_API_BASE` |

Next: [09 · Performance →](09-performance.md)
