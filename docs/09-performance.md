# 9 · Performance — why it stuttered and how it was fixed

The design is animation-heavy (blurs, springs, a swarm of 40+ moving objects, morphing headers). On a
powerful Chrome machine that's fine. On a weak PC — and **especially on Firefox** — it stuttered. This doc
explains *why* in terms you can reuse in an interview, then lists every change.

## 9.1 How a browser draws a frame (the 60-second model)

To show one frame the browser does up to four things:

```mermaid
flowchart LR
    S["1. Style<br/>which CSS applies?"] --> L["2. Layout<br/>sizes & positions"] --> P["3. Paint<br/>draw pixels into layers"] --> C["4. Composite<br/>GPU stacks layers"]
```

* **Cheap:** only *Composite* (changing `transform` or `opacity` on a layer that's already painted).
  The GPU does it; the main thread stays free.
* **Expensive:** *Layout* (changing width/height/top/left) or *Paint* (changing colours, shadows,
  **blur filters**). The CPU repeats lots of work every frame.

Budget: at 60 fps you get **16.7 ms per frame**. Exceed it → the frame is dropped → *stutter*.

**Rule of thumb:** animate only `transform` and `opacity`; avoid animating anything that forces layout or
re-painting big blurred areas.

## 9.2 The culprits (found by reading the code)

| Culprit | Why it hurts | Worse on |
|---|---|---|
| **`backdrop-filter: blur()`** on the sticky header, cards, overlays | For every frame of scrolling the browser must re-blur *everything behind* the element | Firefox, integrated GPUs |
| **Smooth-scroll in JavaScript (Lenis)** | Takes over scrolling from the browser; every frame runs JS on the main thread, fighting the browser's own (already smooth, off-main-thread) scrolling | **Firefox**, slow CPUs |
| **Huge blurred layers moving** (`blur-[52px]` waves on the processing screen) | Big blur radius = lots of pixels to compute; re-done when the layer changes | weak GPUs |
| **Leftover `filter: blur(0px)`** | Framer Motion finishes a blur-in at `blur(0px)` and *leaves the property set*. That's invisible, but it keeps an extra GPU layer alive on dozens of elements forever | everything |
| **Scroll handler doing layout reads on every event** | `getBoundingClientRect()` forces layout; scroll events can fire many times per frame | all |
| **Timers running off-screen** | A `setInterval` updating React state every 2.4 s even when nobody can see the card | all |
| **pdf.js in the first download** | ~500 kB of JS parsed before the landing page is usable | slow networks / CPUs |

## 9.3 What was changed

### 1) Device tiering — `src/perf.js`

```js
const ua = navigator.userAgent;
export const isFirefox = /firefox/i.test(ua);
const cores = navigator.hardwareConcurrency || 4;
const mem   = navigator.deviceMemory || 8;
const saveData = navigator.connection?.saveData === true;
export const isLite = cores <= 4 || mem <= 4 || saveData;

const cl = document.documentElement.classList;
if (isFirefox) cl.add("ff");
if (isLite)    cl.add("lite");
```

It tags `<html class="ff lite">` **before React renders**, and CSS (not JS) does the rest. Same design, cheaper
paint, decided per device. *(Firefox doesn't expose `deviceMemory`, so it relies on the `ff` class.)*

### 2) Lenis only where it helps — `main.jsx`

```js
if (!isFirefox && !isLite && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
  …
}
```

Firefox and weak machines use **native scrolling**, which is already smooth and runs off the main thread.
`scrollToHash()` in `ui.jsx` already had a native `window.scrollTo({behavior:"smooth"})` fallback, so
nothing else changed.

### 3) Drop `backdrop-filter` on those devices — `index.css`

```css
html.ff .backdrop-blur-md,
html.lite .backdrop-blur-md { backdrop-filter: none !important; }

html.ff .bg-white\/60, html.lite .bg-white\/60 { background-color: rgb(255 255 255 / 0.82); }
```

The surfaces were already 60–90 % white, so a slightly firmer fill looks nearly identical but costs nothing.

### 4) Remove the leftover filter

```css
[style*="blur(0px)"] { filter: none !important; }
```

An attribute selector: it matches only elements whose inline style *currently* contains `blur(0px)` —
i.e. animations that have finished. While animating, the style says `blur(3.2px)`, so the rule doesn't
match. One line fixed dozens of permanent GPU layers.

### 5) Cache the animated glows — `.glow-layer`

```css
.glow-layer { will-change: transform, opacity; transform: translateZ(0); backface-visibility: hidden; }
```

The blur is rasterised **once** into a GPU texture, and then only the texture is moved/scaled each frame.
Applied to the animated waves in `IngestLoader.jsx`. On `lite` devices the blur radius is also reduced.

### 6) Throttle scroll work with `requestAnimationFrame` — `Header.jsx`

```js
let raf = 0;
const sync = () => { if (!raf) raf = requestAnimationFrame(run); };   // at most once per frame
window.addEventListener("scroll", sync, { passive: true });
```

`run()` does the layout read (`footer.getBoundingClientRect()`). The footer element is now cached instead of
queried on every event. `{ passive: true }` promises the browser the handler won't `preventDefault()`, so it
doesn't have to wait for it before scrolling.

### 7) Sleep off-screen — `BentoGrid.jsx`

`CitationStage` was the only demo whose timer ran forever; it now uses `useInView` like the others.
(`FlowStream` already paused its animations when off-screen.)

### 8) Code splitting — `App.jsx` + `vite.config.js`

* `ChatInterface` (and pdf.js) → lazy chunk, preloaded as soon as an upload starts.
* `react` and `framer-motion` → separate vendor chunks, which the browser caches across deployments.

Build output after the change:

```
index-….js          126 kB   ← the landing page code
react-….js          134 kB   ← cached vendor chunk
motion-….js         157 kB   ← cached vendor chunk
ChatInterface-….js  534 kB   ← loaded only when needed (includes pdf.js)
```

## 9.4 What was *already* good (and kept)

* `FlowStream` uses the **Web Animations API** with pre-sampled keyframes of only `transform` + `opacity`
  → runs on the compositor; the layout search runs once, with a seeded RNG, so it's identical every load.
* `contain: layout style` + `will-change` on `.flow-item`.
* Pausing animations via `IntersectionObserver`.
* `prefers-reduced-motion` support.

## 9.5 How to measure (don't trust feelings)

1. Chrome DevTools → **Performance** → record while scrolling → look for long yellow (JS) or purple (layout)
   blocks and a red FPS bar.
2. DevTools → **Rendering** → *Paint flashing* shows what repaints each frame; *Layer borders* shows
   compositor layers.
3. Firefox → **Performance** panel / `about:support` (check "Compositing: WebRender").
4. Throttle the CPU 4× or 6× in DevTools to emulate a "potato PC".
5. `npm run build` and compare chunk sizes.

> I could not measure real frame rates in this environment — the changes target well-known causes. Test on
> your slowest machine and tell me where it still hurts.

## 9.6 Interview soundbite

*"I treated it as a rendering-pipeline problem: keep animation on the compositor, avoid paint-heavy
effects like backdrop-filter and big blurs on weak devices, stop JS from fighting the browser's native
scroll on Firefox, make everything sleep off-screen, and split the bundle so the landing page doesn't pay
for pdf.js."*

Next: [10 · Run, test, deploy →](10-run-test-deploy.md)
