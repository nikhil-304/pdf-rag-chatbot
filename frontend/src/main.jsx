import React from "react";
import ReactDOM from "react-dom/client";
import Lenis from "lenis";
import App from "./App";
import ErrorBoundary from "./components/ErrorBoundary";
import { scrollState } from "./components/ui";
import "./index.css";

// Smooth page scrolling (skipped for users who prefer reduced motion).
// One rAF loop drives Lenis; heavy visuals read scrollState.busy and ease off while scrolling.
if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
  scrollState.lenis = lenis;
  let idle;
  lenis.on("scroll", () => {
    scrollState.busy = true;
    clearTimeout(idle);
    idle = setTimeout(() => (scrollState.busy = false), 140);
  });
  const raf = (t) => {
    lenis.raf(t);
    requestAnimationFrame(raf);
  };
  requestAnimationFrame(raf);
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);
