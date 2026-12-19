import React from "react";
import ReactDOM from "react-dom/client";
import Lenis from "lenis";
import App from "./App";
import ErrorBoundary from "./components/ErrorBoundary";
import { scrollState } from "./components/ui";
import "./index.css";
import { isFirefox, isLite } from "./perf";

// Smooth page scrolling (skipped for reduced motion). JS-driven smooth scroll fights the browser on
// Firefox and on weak machines (native scrolling is already smooth there and runs off the main
// thread), so Lenis only runs where it helps.
// One rAF loop drives Lenis; heavy visuals read scrollState.busy and ease off while scrolling.
if (!isFirefox && !isLite && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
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
