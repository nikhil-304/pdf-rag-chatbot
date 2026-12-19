import React, { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ease, formatBytes } from "./ui";

const STAGES = [
  {
    key: "read",
    words: ["Reading", "your", "document"],
    accentIdx: 2,
    accentClass: "text-tomato",
  },
  {
    key: "analyze",
    words: ["Indexing", "every", "passage"],
    accentIdx: 2,
    accentClass: "text-sky",
  },
  {
    key: "ready",
    words: ["Ready", "to", "chat"],
    accentIdx: 2,
    accentClass: "text-mint",
  },
];

const SPRING = { type: "spring", stiffness: 300, damping: 26, mass: 0.85 };

/** Truncate long filenames in the middle so the start and .pdf extension stay visible. */
function formatFileName(name, max = 30) {
  if (!name || name.length <= max) return name;
  const dot = name.lastIndexOf(".");
  const ext = dot > 0 && name.length - dot <= 6 ? name.slice(dot) : "";
  const stem = ext ? name.slice(0, dot) : name;
  const keepEnd = Math.min(6, Math.floor((max - ext.length - 1) * 0.35));
  const keepStart = max - ext.length - keepEnd - 1;
  if (keepStart < 4) return `${name.slice(0, max - 1)}…`;
  return `${stem.slice(0, keepStart)}…${keepEnd > 0 ? stem.slice(-keepEnd) : ""}${ext}`;
}

const PRECISION_ARCS = [
  { r: 88, stroke: "rgb(var(--tomato))", dash: "64 490", dur: 3.4, dir: 1, width: 2.8 },
  { r: 88, stroke: "rgb(var(--sky))", dash: "96 460", dur: 4.6, dir: -1, width: 2.8 },
  { r: 74, stroke: "rgb(var(--sun))", dash: "46 420", dur: 3.0, dir: 1, width: 2.2 },
  { r: 74, stroke: "rgb(var(--mint))", dash: "74 390", dur: 4.0, dir: -1, width: 2.2 },
];

const EQUALIZER_BARS = [
  { color: "rgb(var(--tomato))", h: [18, 46, 22], delay: 0 },
  { color: "rgb(var(--sun))", h: [34, 16, 50], delay: 0.12 },
  { color: "rgb(var(--sky))", h: [50, 26, 56], delay: 0.24 },
  { color: "rgb(var(--mint))", h: [30, 50, 20], delay: 0.36 },
  { color: "rgb(var(--lilac))", h: [20, 38, 26], delay: 0.48 },
];

/**
 * Pure GPU-composited Top & Bottom AI Edge Waveforms:
 * Smooth Google-shades gradient waves (Sky, Tomato, Sun, Mint, Lilac)
 * anchored to the top and bottom of the viewport — lightweight & 60fps.
 */
function AmbientEdgeWaves({ stageIdx, reduceMotion }) {
  const swell = stageIdx === 1 ? 1.18 : stageIdx === 2 ? 0.92 : 1;

  return (
    <motion.div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      initial={{ opacity: 0, scaleX: 0.4 }}
      animate={{ opacity: 1, scaleX: 1 }}
      transition={{ duration: 0.8, ease }}
      aria-hidden="true"
    >
      {/* Top Edge AI Wave */}
      <motion.div
        className="absolute -top-10 inset-x-[-12%] h-[160px] origin-top"
        animate={reduceMotion ? undefined : { scaleY: swell }}
        exit={reduceMotion ? undefined : { y: -120, opacity: 0 }}
        transition={{ duration: 0.65, ease }}
      >
        <motion.div
          className="absolute inset-0 rounded-[100%] glow-layer opacity-45 blur-[48px]"
          style={{
            background:
              "linear-gradient(90deg, transparent 5%, rgb(var(--sky) / 0.5) 28%, rgb(var(--lilac) / 0.45) 50%, rgb(var(--mint) / 0.45) 72%, transparent 95%)",
          }}
          animate={
            reduceMotion
              ? undefined
              : { x: ["-4%", "4%", "-4%"], scaleY: [0.85, 1.15, 0.85] }
          }
          transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="absolute inset-x-[10%] top-0 h-[110px] rounded-[100%] glow-layer opacity-40 blur-[40px]"
          style={{
            background:
              "linear-gradient(90deg, transparent 8%, rgb(var(--sun) / 0.45) 35%, rgb(var(--tomato) / 0.35) 60%, rgb(var(--sky) / 0.45) 85%, transparent 96%)",
          }}
          animate={
            reduceMotion
              ? undefined
              : { x: ["5%", "-5%", "5%"], scaleY: [1.1, 0.8, 1.1] }
          }
          transition={{ duration: 5.5, repeat: Infinity, ease: "easeInOut" }}
        />
      </motion.div>

      {/* Bottom Edge AI Waveform */}
      <motion.div
        className="absolute -bottom-12 inset-x-[-14%] h-[210px] origin-bottom"
        animate={reduceMotion ? undefined : { scaleY: swell }}
        exit={reduceMotion ? undefined : { y: 140, opacity: 0 }}
        transition={{ duration: 0.65, ease }}
      >
        {/* Primary wide wave (Sky -> Mint -> Sun) */}
        <motion.div
          className="absolute inset-0 rounded-[100%] glow-layer opacity-60 blur-[52px]"
          style={{
            background:
              "linear-gradient(90deg, transparent 4%, rgb(var(--sky) / 0.65) 24%, rgb(var(--mint) / 0.6) 50%, rgb(var(--sun) / 0.6) 76%, transparent 96%)",
          }}
          animate={
            reduceMotion
              ? undefined
              : { x: ["-5%", "5%", "-5%"], scaleY: [0.88, 1.18, 0.88] }
          }
          transition={{ duration: 6.2, repeat: Infinity, ease: "easeInOut" }}
        />

        {/* Secondary counter-wave (Tomato -> Sun -> Sky) */}
        <motion.div
          className="absolute inset-x-[8%] bottom-0 h-[150px] rounded-[100%] glow-layer opacity-55 blur-[42px]"
          style={{
            background:
              "linear-gradient(90deg, transparent 6%, rgb(var(--tomato) / 0.6) 28%, rgb(var(--sun) / 0.65) 52%, rgb(var(--sky) / 0.6) 76%, transparent 94%)",
          }}
          animate={
            reduceMotion
              ? undefined
              : { x: ["6%", "-6%", "6%"], scaleY: [1.15, 0.82, 1.15] }
          }
          transition={{ duration: 4.8, repeat: Infinity, ease: "easeInOut" }}
        />

        {/* Crisp inner crest glow along the bottom */}
        <motion.div
          className="absolute inset-x-[18%] bottom-6 h-[56px] rounded-[100%] glow-layer opacity-50 blur-[24px]"
          style={{
            background:
              "linear-gradient(90deg, rgb(var(--tomato) / 0.5), rgb(var(--sun) / 0.55), rgb(var(--sky) / 0.6), rgb(var(--mint) / 0.55))",
          }}
          animate={
            reduceMotion
              ? undefined
              : { scaleX: [0.92, 1.08, 0.92], opacity: [0.4, 0.65, 0.4] }
          }
          transition={{ duration: 3.6, repeat: Infinity, ease: "easeInOut" }}
        />
      </motion.div>
    </motion.div>
  );
}

/**
 * Precision orbital arcs + morphing centerpiece glyph:
 * 1. Crisp tomato PDF emblem with optical scan sweep
 * 2. Living 5-bar brand equalizer
 * 3. Signature sky chat bubble with bouncing dots
 */
function PrecisionSculpture({ stageIdx, reduceMotion }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.68, rotate: -6, filter: "blur(8px)" }}
      animate={{ opacity: 1, scale: 1, rotate: 0, filter: "blur(0px)" }}
      transition={{ ...SPRING, delay: 0.14 }}
      className="relative grid h-[220px] w-[220px] place-items-center"
    >
      {/* Expanding subtle AI sonar pulses */}
      {!reduceMotion &&
        [0, 1].map((k) => (
          <motion.span
            key={k}
            className="pointer-events-none absolute h-[104px] w-[104px] rounded-[30px] border border-sky/25"
            initial={{ scale: 1, opacity: 0 }}
            animate={{ scale: [1, 1.85], opacity: [0.38, 0] }}
            transition={{ duration: 2.8, repeat: Infinity, delay: 0.35 + k * 1.4, ease: "easeOut" }}
          />
        ))}

      {/* Soft breathing iridescent aura behind the squircle */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute h-[124px] w-[124px] rounded-full glow-layer blur-[26px]"
        style={{
          background:
            "conic-gradient(from 0deg, rgb(var(--tomato)/.6), rgb(var(--sun)/.6), rgb(var(--sky)/.65), rgb(var(--mint)/.6), rgb(var(--tomato)/.6))",
        }}
        initial={{ opacity: 0, scale: 0.6 }}
        animate={reduceMotion ? { opacity: 0.45 } : { opacity: 0.45, rotate: 360, scale: [0.95, 1.12, 0.95] }}
        transition={{
          opacity: { duration: 0.5, delay: 0.15 },
          rotate: { duration: 8, repeat: Infinity, ease: "linear" },
          scale: { duration: 3, repeat: Infinity, ease: "easeInOut" },
        }}
      />

      {/* Precision orbital SVG arcs — trace themselves in as the card lands */}
      <motion.svg
        viewBox="0 0 220 220"
        className="pointer-events-none absolute inset-0 h-full w-full"
        initial={{ opacity: 0, scale: 0.82 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.6, delay: 0.12, ease }}
        aria-hidden="true"
      >
        <motion.circle
          cx="110"
          cy="110"
          r="88"
          fill="none"
          stroke="rgb(var(--ink) / 0.06)"
          strokeWidth="1.5"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.7, delay: 0.1, ease }}
        />
        <motion.circle
          cx="110"
          cy="110"
          r="74"
          fill="none"
          stroke="rgb(var(--ink) / 0.045)"
          strokeWidth="1.5"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.7, delay: 0.18, ease }}
        />

        {PRECISION_ARCS.map((arc, i) => (
          <motion.circle
            key={i}
            cx="110"
            cy="110"
            r={arc.r}
            fill="none"
            stroke={arc.stroke}
            strokeWidth={arc.width}
            strokeLinecap="round"
            strokeDasharray={arc.dash}
            style={{ transformOrigin: "110px 110px" }}
            animate={reduceMotion ? undefined : { rotate: 360 * arc.dir }}
            transition={{ duration: arc.dur, repeat: Infinity, ease: "linear" }}
          />
        ))}
      </motion.svg>

      {/* Centerpiece Tactile Squircle */}
      <motion.div
        layout
        transition={SPRING}
        className="relative grid h-[104px] w-[104px] place-items-center overflow-hidden rounded-[30px] bg-white shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_0_0_1px_rgb(var(--ink)/0.06),0_12px_28px_-12px_rgb(var(--ink)/0.08)]"
      >
        <AnimatePresence mode="wait" initial={false}>
          {stageIdx === 0 && (
            <motion.div
              key="glyph-pdf"
              initial={{ opacity: 0, scale: 0.72, filter: "blur(6px)" }}
              animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
              exit={{ opacity: 0, scale: 0.72, filter: "blur(6px)" }}
              transition={SPRING}
              className="relative grid place-items-center"
            >
              {/* Crisp custom PDF emblem */}
              <svg width="46" height="54" viewBox="0 0 36 42" fill="none" aria-hidden="true">
                <path
                  d="M8 2H22L32 12V34C32 37.3137 29.3137 40 26 40H8C4.68629 40 2 37.3137 2 34V8C2 4.68629 4.68629 2 8 2Z"
                  fill="rgb(var(--tomato))"
                />
                <path d="M22 2V9C22 10.6569 23.3431 12 25 12H32L22 2Z" fill="#FFA995" />
                <text
                  x="17"
                  y="30"
                  textAnchor="middle"
                  fill="#FFFFFF"
                  fontSize="10"
                  fontWeight="800"
                  fontFamily="Inter, sans-serif"
                  letterSpacing="-0.03em"
                >
                  PDF
                </text>
              </svg>

              {/* Optical scan sweep */}
              {!reduceMotion && (
                <motion.div
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-x-6 h-4 bg-gradient-to-b from-transparent via-white/80 to-transparent"
                  animate={{ top: ["-20%", "115%", "-20%"] }}
                  transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
                />
              )}
            </motion.div>
          )}

          {stageIdx === 1 && (
            <motion.div
              key="glyph-eq"
              initial={{ opacity: 0, scale: 0.72, filter: "blur(6px)" }}
              animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
              exit={{ opacity: 0, scale: 0.72, filter: "blur(6px)" }}
              transition={SPRING}
              className="flex h-14 items-center gap-[6px]"
              aria-hidden="true"
            >
              {EQUALIZER_BARS.map((bar, idx) => (
                <motion.span
                  key={idx}
                  className="w-[6px] rounded-full"
                  style={{ backgroundColor: bar.color }}
                  animate={reduceMotion ? { height: 28 } : { height: bar.h }}
                  transition={{
                    duration: 0.85,
                    repeat: Infinity,
                    repeatType: "reverse",
                    delay: bar.delay,
                    ease: "easeInOut",
                  }}
                />
              ))}
            </motion.div>
          )}

          {stageIdx === 2 && (
            <motion.div
              key="glyph-chat"
              initial={{ opacity: 0, scale: 0.72, filter: "blur(6px)" }}
              animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
              exit={{ opacity: 0, scale: 0.72, filter: "blur(6px)" }}
              transition={SPRING}
              className="bubble-me flex h-12 w-16 items-center justify-center gap-1.5 rounded-[18px] rounded-bl-[6px] shadow-[0_14px_26px_-10px_rgb(var(--sky)/0.7)]"
              aria-hidden="true"
            >
              <span className="typing-dot h-2 w-2 rounded-full bg-white" style={{ animationDelay: "0ms" }} />
              <span className="typing-dot h-2 w-2 rounded-full bg-white" style={{ animationDelay: "160ms" }} />
              <span className="typing-dot h-2 w-2 rounded-full bg-white" style={{ animationDelay: "320ms" }} />
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
}

/**
 * Precision Family-inspired loader:
 * Concentric brand arcs orbiting a tactile squircle that morphs from
 * PDF -> Living Equalizer -> Chat Bubble, with staggered word-by-word typography.
 */
export function IngestOverlay({ file }) {
  const reduceMotion = useReducedMotion();
  const [stageIdx, setStageIdx] = useState(0);

  useEffect(() => {
    const t1 = setTimeout(() => setStageIdx(1), 1000);
    const t2 = setTimeout(() => setStageIdx(2), 2100);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  const stage = STAGES[stageIdx];
  const fileName = file?.name || "Sample document.pdf";

  return (
    <motion.div
      role="status"
      aria-live="polite"
      className="desk fixed inset-0 z-[70] grid place-items-center overflow-hidden p-6"
      initial={
        reduceMotion
          ? { opacity: 0 }
          : { clipPath: "circle(0% at 50% 50%)", opacity: 0.9 }
      }
      animate={
        reduceMotion
          ? { opacity: 1 }
          : { clipPath: "circle(150% at 50% 50%)", opacity: 1 }
      }
      exit={
        reduceMotion
          ? { opacity: 0 }
          : { clipPath: "circle(0% at 50% 50%)", opacity: 0.9 }
      }
      transition={{ duration: 0.78, ease }}
    >
      <AmbientEdgeWaves stageIdx={stageIdx} reduceMotion={reduceMotion} />
      <div className="relative flex w-full max-w-full min-w-0 flex-col items-center text-center">
        <PrecisionSculpture stageIdx={stageIdx} reduceMotion={reduceMotion} />

        {/* Staggered word-by-word kinetic headline */}
        <div className="mt-4 flex h-[40px] items-center justify-center overflow-hidden">
          <AnimatePresence mode="wait" initial={false}>
            <motion.h2
              key={stage.key}
              className="display flex items-center gap-[0.26em] text-[clamp(24px,3.8vw,30px)] text-ink"
            >
              {stage.words.map((word, idx) => (
                <motion.span
                  key={word}
                  initial={{ opacity: 0, y: 12, filter: "blur(6px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  exit={{ opacity: 0, y: -10, filter: "blur(6px)" }}
                  transition={{ duration: 0.32, delay: idx * 0.055, ease }}
                  className={idx === stage.accentIdx ? stage.accentClass : undefined}
                >
                  {word}
                </motion.span>
              ))}
            </motion.h2>
          </AnimatePresence>
        </div>

        {/* Subtle white filename capsule */}
        <motion.div
          layout
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...SPRING, delay: 0.24 }}
          title={fileName}
          className="mt-3.5 inline-flex max-w-[min(340px,84vw)] items-center gap-2 rounded-full bg-white/90 px-3.5 py-1.5 text-ink shadow-[0_0_0_1px_rgb(var(--ink)/0.07),0_10px_24px_-12px_rgb(var(--ink)/0.14)] backdrop-blur-md"
        >
          <span
            className={`h-1.5 w-1.5 shrink-0 rounded-full transition-colors duration-300 ${
              stageIdx === 0
                ? "bg-tomato"
                : stageIdx === 1
                  ? "bg-sky"
                  : "bg-mint"
            }`}
          />
          <span className="min-w-0 truncate text-[12.5px] font-medium tracking-[-0.01em]">
            {formatFileName(fileName)}
          </span>
          {file && (
            <span className="tnum shrink-0 text-[11.5px] text-dim">
              {formatBytes(file.size)}
            </span>
          )}
        </motion.div>
      </div>
    </motion.div>
  );
}
