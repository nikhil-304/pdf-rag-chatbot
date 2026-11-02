import React, { createContext, useContext, useEffect, useRef } from "react";
import { motion, motionValue, useTransform } from "framer-motion";

const INK = "rgb(var(--ink))";

/** Provides the hero's normalised pointer position (-1..1) to every Sticker. */
export const ParallaxContext = createContext({ x: motionValue(0), y: motionValue(0) });

/* ────────────────────────────────────────────────
   Stickers
   ──────────────────────────────────────────────── */
export const Spark = ({ color = "sun", className = "" }) => (
  <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
    <path d="M20 2 Q22 18 38 20 Q22 22 20 38 Q18 22 2 20 Q18 18 20 2Z" fill={`rgb(var(--${color}))`} />
  </svg>
);

export const Heart = ({ className = "" }) => (
  <svg viewBox="0 0 48 44" className={className} aria-hidden="true">
    <path d="M24 42C8 30 2 20 2 12A10 10 0 0 1 24 8A10 10 0 0 1 46 12C46 20 40 30 24 42Z" fill="rgb(var(--tomato))" />
    <path d="M10 12Q10 8 15 8" stroke="#fff" strokeOpacity=".6" strokeWidth="3" strokeLinecap="round" fill="none" />
  </svg>
);

export const PdfBadge = ({ className = "" }) => (
  <svg viewBox="0 0 84 100" className={className} aria-hidden="true">
    <rect x="4" y="4" width="76" height="92" rx="16" fill="#fff" stroke="rgb(var(--ink) / .08)" strokeWidth="2" />
    <path d="M52 4 L80 32 V20 A16 16 0 0 0 64 4Z" fill="rgb(var(--ink) / .06)" />
    <rect x="14" y="52" width="56" height="26" rx="8" fill="rgb(var(--tomato))" />
    <text x="42" y="71" textAnchor="middle" fontFamily="Inter, sans-serif" fontWeight="800" fontSize="16" fill="#fff" letterSpacing="-0.5">
      PDF
    </text>
    <g fill="rgb(var(--ink) / .14)">
      <rect x="14" y="22" width="40" height="6" rx="3" />
      <rect x="14" y="34" width="28" height="6" rx="3" />
    </g>
  </svg>
);

export const Bubble = ({ className = "" }) => (
  <svg viewBox="0 0 120 80" className={className} aria-hidden="true">
    <path d="M22 4H98A18 18 0 0 1 116 22V40A18 18 0 0 1 98 58H52L28 76V58H22A18 18 0 0 1 4 40V22A18 18 0 0 1 22 4Z" fill="rgb(var(--mint))" />
    <g fill="#fff">
      <circle cx="38" cy="31" r="6" />
      <circle cx="60" cy="31" r="6" />
      <circle cx="82" cy="31" r="6" />
    </g>
  </svg>
);

export const Magnifier = ({ className = "" }) => (
  <svg viewBox="0 0 90 90" className={className} aria-hidden="true">
    <circle cx="38" cy="38" r="26" fill="rgb(var(--sky) / .18)" stroke="rgb(var(--sky))" strokeWidth="9" />
    <path d="M58 58 L80 80" stroke={INK} strokeWidth="10" strokeLinecap="round" />
    <path d="M24 30 Q28 22 36 20" stroke="#fff" strokeWidth="4" strokeLinecap="round" fill="none" />
  </svg>
);

export const Coin = ({ className = "", label = "p.7" }) => (
  <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
    <circle cx="40" cy="40" r="36" fill="rgb(var(--sun))" />
    <circle cx="40" cy="40" r="28" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="3" strokeDasharray="2 6" strokeLinecap="round" />
    <text x="40" y="47" textAnchor="middle" fontFamily="Inter, sans-serif" fontWeight="700" fontSize="19" fill={INK}>
      {label}
    </text>
  </svg>
);

export const Highlighter = ({ className = "" }) => (
  <svg viewBox="0 0 100 40" className={className} aria-hidden="true">
    <rect x="22" y="6" width="70" height="28" rx="9" fill="rgb(var(--pink))" />
    <rect x="22" y="6" width="22" height="28" fill="rgb(var(--ink))" opacity=".85" />
    <path d="M22 6 L4 14 V26 L22 34Z" fill="rgb(var(--sun))" />
    <path d="M4 14 L22 6" stroke={INK} strokeWidth="2" strokeLinecap="round" />
  </svg>
);

/**
 * Sticker — floats, parallaxes with the cursor, and can be flung around.
 * Let go and it springs home (Framer's dragSnapToOrigin).
 */
export function Sticker({ children, className = "", style, depth = 18, rot = 0, delay = 0 }) {
  const par = useContext(ParallaxContext);
  const px = useTransform(par.x, (v) => v * depth);
  const py = useTransform(par.y, (v) => v * depth);

  return (
    <motion.div className={`absolute ${className}`} style={{ ...style, x: px, y: py }}>
      <motion.div
        drag
        dragSnapToOrigin
        dragElastic={0.6}
        dragTransition={{ bounceStiffness: 260, bounceDamping: 14 }}
        whileDrag={{ scale: 1.1, rotate: rot + 6, cursor: "grabbing", filter: "drop-shadow(0 18px 18px rgba(20,17,15,.22))" }}
        whileHover={{ scale: 1.05 }}
        style={{ rotate: rot, cursor: "grab", touchAction: "none" }}
        transition={{ type: "spring", stiffness: 300, damping: 18 }}
      >
        <motion.div animate={{ y: [0, -9, 0], rotate: [0, 1.2, 0] }} transition={{ duration: 5 + delay, repeat: Infinity, ease: "easeInOut", delay: -delay }}>
          {children}
        </motion.div>
      </motion.div>
    </motion.div>
  );
}
