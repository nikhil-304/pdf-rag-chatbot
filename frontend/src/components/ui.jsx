import React, { useEffect, useId, useState } from "react";

export const AUTHOR = {
  name: "Nikhil Shrivastava",
  url: "https://www.linkedin.com/in/nikhil304/",
  github: "https://github.com/nikhil-304",
  x: "https://x.com/NikhilShri304",
};

/** Shared easing/spring presets so every surface moves the same way. */
export const spring = { type: "spring", stiffness: 380, damping: 32, mass: 0.8 };
export const ease = [0.22, 1, 0.36, 1];

/** true while the element is on screen (toggles both ways). */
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

export const formatBytes = (b) => (b >= 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);

/**
 * App icon: a PDF-red tile, a white page with a chat tail, and one
 * highlighted line (the citation). Used as logo, avatar and favicon.
 */
export function Logo({ size = 28 }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className="shrink-0">
      <defs>
        <linearGradient id={id + "g"} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ff6c5f" />
          <stop offset="1" stopColor="#d3231d" />
        </linearGradient>
        <linearGradient id={id + "s"} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".34" />
          <stop offset=".55" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="60" height="60" rx="17" fill={`url(#${id}g)`} />
      <rect x="2" y="2" width="60" height="60" rx="17" fill={`url(#${id}s)`} />
      <rect x="2.5" y="2.5" width="59" height="59" rx="16.5" fill="none" stroke="#fff" strokeOpacity=".3" />
      <path d="M24 12H36L48 24V39A8 8 0 0 1 40 47H31L21 55V47.2A8 8 0 0 1 16 40V20A8 8 0 0 1 24 12Z" fill="#000" fillOpacity=".16" transform="translate(0 1.6)" />
      <path d="M24 12H36L48 24V39A8 8 0 0 1 40 47H31L21 55V47.2A8 8 0 0 1 16 40V20A8 8 0 0 1 24 12Z" fill="#fff" />
      <path d="M36 12V20A4 4 0 0 0 40 24H48Z" fill="#ffcfca" />
      <rect x="22" y="28" width="15" height="3.4" rx="1.7" fill="#d3231d" fillOpacity=".22" />
      <rect x="21" y="33.3" width="24" height="6.2" rx="2.4" fill="#ffd25a" />
      <rect x="22" y="35.1" width="19" height="2.6" rx="1.3" fill="#14110f" fillOpacity=".6" />
      <rect x="22" y="41.4" width="10" height="3.4" rx="1.7" fill="#d3231d" fillOpacity=".22" />
    </svg>
  );
}

export function Wordmark({ size = 26 }) {
  return (
    <span className="inline-flex items-center gap-2">
      <Logo size={size} />
      <span className="display text-[20px] tracking-[-0.045em]">PDFChat</span>
    </span>
  );
}

export function Kbd({ children, className = "" }) {
  return <span className={`kbd ${className}`}>{children}</span>;
}

/** Set by the smooth-scroll loop; heavy canvases/animations throttle themselves while true. */
export const scrollState = { busy: false, lenis: null };

/** Smooth-scroll to an in-page anchor like "#features" (Lenis when active, native smooth otherwise). */
export function scrollToHash(hash, offset = -88) {
  const el = hash === "#top" ? null : document.querySelector(hash);
  if (hash !== "#top" && !el) return;
  if (scrollState.lenis) {
    scrollState.lenis.scrollTo(el || 0, { offset: el ? offset : 0, duration: 1.8, easing: (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t)) });
  } else if (el) {
    const y = el.getBoundingClientRect().top + window.scrollY + offset;
    window.scrollTo({ top: y, behavior: "smooth" });
  } else {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  history.replaceState(null, "", hash === "#top" ? location.pathname + location.search : hash);
}
