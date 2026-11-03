import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowDown, AlertCircle, X } from "lucide-react";
import { ease, spring, formatBytes } from "./ui";

/**
 * Full-viewport takeover while a file is being dragged over the page.
 * The dashed frame draws itself, the corners breathe, the page behind blurs.
 */
export function DropOverlay({ show }) {
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="pointer-events-none fixed inset-0 z-[60] grid place-items-center p-4 sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
        >
          <motion.div
            className="absolute inset-0 bg-bg/70 backdrop-blur-xl"
            initial={{ backdropFilter: "blur(0px)" }}
            animate={{ backdropFilter: "blur(18px)" }}
          />
          <motion.div
            className="relative h-full w-full max-w-[1400px] rounded-[28px]"
            initial={{ scale: 0.96, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.98, opacity: 0 }}
            transition={spring}
          >
            <svg className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
              <motion.rect
                x="1.5"
                y="1.5"
                rx="28"
                style={{ width: "calc(100% - 3px)", height: "calc(100% - 3px)" }}
                fill="rgb(var(--accent) / 0.04)"
                stroke="rgb(var(--accent))"
                strokeWidth="2"
                strokeDasharray="10 10"
                animate={{ strokeDashoffset: [0, -200] }}
                transition={{ duration: 6, repeat: Infinity, ease: "linear" }}
              />
            </svg>
            {["left-6 top-6", "right-6 top-6 rotate-90", "bottom-6 right-6 rotate-180", "bottom-6 left-6 -rotate-90"].map((c, i) => (
              <motion.span
                key={i}
                className={`absolute h-6 w-6 border-l-[3px] border-t-[3px] border-accent ${c}`}
                style={{ borderTopLeftRadius: 8 }}
                animate={{ scale: [1, 1.25, 1] }}
                transition={{ duration: 1.6, repeat: Infinity, delay: i * 0.15, ease: "easeInOut" }}
              />
            ))}
            <div className="absolute inset-0 grid place-items-center">
              <div className="text-center">
                <motion.div
                  className="mx-auto mb-6 grid h-20 w-20 place-items-center rounded-3xl bg-white shadow-[0_0_0_1px_rgb(var(--ink)/.08),0_30px_60px_-20px_rgb(var(--accent)/.5)]"
                  animate={{ y: [0, -8, 0] }}
                  transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
                >
                  <ArrowDown className="h-8 w-8 text-accent" strokeWidth={2} />
                </motion.div>
                <p className="text-[34px] font-semibold tracking-[-0.04em]">Drop to start chatting</p>
                <p className="mt-1.5 text-[15px] text-dim">PDF files up to 10 MB</p>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

const PHASES = ["Reading your document", "Finding what matters", "Getting it ready to chat"];
const STAR = "M12 0C12.8 7.2 16.8 11.2 24 12C16.8 12.8 12.8 16.8 12 24C11.2 16.8 7.2 12.8 0 12C7.2 11.2 11.2 7.2 12 0Z";

const Star = ({ size, className = "", style }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} className={className} style={style} aria-hidden="true">
    <path d={STAR} fill="currentColor" />
  </svg>
);

/**
 * "Thinking" loader: a living gradient orb with a twinkling four-point spark,
 * soft rings breathing out of it, and little sparks in orbit.
 */
export function IngestOverlay({ file }) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setStep((s) => (s + 1) % PHASES.length), 1500);
    return () => clearInterval(t);
  }, []);

  return (
    <motion.div
      className="desk fixed inset-0 z-[70] grid place-items-center p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.03 }}
      transition={{ duration: 0.45 }}
    >
      <div className="flex flex-col items-center">
        <div className="relative grid h-[260px] w-[260px] place-items-center">
          {/* rings breathing outward */}
          {[0, 1, 2].map((k) => (
            <motion.span
              key={k}
              className="absolute h-[110px] w-[110px] rounded-full border border-sky/40"
              animate={{ scale: [1, 2.3], opacity: [0.5, 0] }}
              transition={{ duration: 3, repeat: Infinity, delay: k, ease: "easeOut" }}
            />
          ))}

          {/* soft colour halo */}
          <motion.span
            className="absolute h-[170px] w-[170px] rounded-full opacity-60 blur-[22px]"
            style={{ background: "conic-gradient(from 0deg, rgb(var(--sky)), rgb(var(--lilac)), rgb(var(--pink)), rgb(var(--sun)), rgb(var(--mint)), rgb(var(--sky)))" }}
            animate={{ rotate: 360, scale: [1, 1.12, 1] }}
            transition={{ rotate: { duration: 7, repeat: Infinity, ease: "linear" }, scale: { duration: 2.6, repeat: Infinity, ease: "easeInOut" } }}
          />

          {/* the orb */}
          <motion.span
            className="absolute h-[104px] w-[104px] rounded-full shadow-[0_20px_40px_-14px_rgb(var(--lilac)/.7)]"
            style={{ background: "conic-gradient(from 0deg, rgb(var(--sky)), rgb(var(--lilac)), rgb(var(--pink)), rgb(var(--sun)), rgb(var(--mint)), rgb(var(--sky)))" }}
            animate={{ rotate: -360, scale: [1, 1.07, 1] }}
            transition={{ rotate: { duration: 5, repeat: Infinity, ease: "linear" }, scale: { duration: 2.2, repeat: Infinity, ease: "easeInOut" } }}
          />
          <span className="absolute h-[104px] w-[104px] rounded-full" style={{ background: "radial-gradient(circle at 32% 26%, rgb(255 255 255 / .85), rgb(255 255 255 / 0) 55%)" }} />

          {/* the spark */}
          <motion.div className="relative text-white drop-shadow-[0_2px_8px_rgba(20,17,15,.25)]" animate={{ rotate: [0, 90], scale: [1, 1.18, 1] }} transition={{ rotate: { duration: 4, repeat: Infinity, ease: "easeInOut" }, scale: { duration: 2, repeat: Infinity, ease: "easeInOut" } }}>
            <Star size={44} />
          </motion.div>

          {/* sparks in orbit */}
          {[
            { d: 7, size: 12, c: "text-sky", r: 112, start: 0 },
            { d: 9, size: 9, c: "text-pink", r: 124, start: 120 },
            { d: 11, size: 10, c: "text-sun", r: 104, start: 240 },
          ].map((o, k) => (
            <motion.span key={k} className="absolute inset-0" initial={{ rotate: o.start }} animate={{ rotate: o.start + 360 }} transition={{ duration: o.d, repeat: Infinity, ease: "linear" }}>
              <motion.span className={`absolute left-1/2 top-1/2 ${o.c}`} style={{ marginLeft: -o.size / 2, marginTop: -o.r - o.size / 2 }} animate={{ scale: [0.6, 1.2, 0.6], opacity: [0.4, 1, 0.4] }} transition={{ duration: 1.8, repeat: Infinity, delay: k * 0.4 }}>
                <Star size={o.size} />
              </motion.span>
            </motion.span>
          ))}
        </div>

        <div className="relative mt-1 h-[38px] overflow-hidden text-center">
          <AnimatePresence mode="wait">
            <motion.p
              key={step}
              initial={{ y: 26, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -26, opacity: 0 }}
              transition={{ duration: 0.35, ease }}
              className="shimmer-text text-[clamp(22px,3.6vw,28px)] font-semibold tracking-[-0.03em]"
            >
              {PHASES[step]}…
            </motion.p>
          </AnimatePresence>
        </div>
        <p className="tnum mt-2 max-w-[80vw] truncate text-[13px] font-medium text-faint">
          {file?.name} {file ? `· ${formatBytes(file.size)}` : ""}
        </p>
      </div>
    </motion.div>
  );
}

/** Dismissible error toast. */
export function Toast({ message, onClose }) {
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(onClose, 6000);
    return () => clearTimeout(t);
  }, [message, onClose]);

  return (
    <AnimatePresence>
      {message && (
        <motion.div
          initial={{ x: "-50%", y: 40, opacity: 0, scale: 0.96 }}
          animate={{ x: "-50%", y: 0, opacity: 1, scale: 1 }}
          exit={{ x: "-50%", y: 20, opacity: 0 }}
          transition={spring}
          className="fixed bottom-6 left-1/2 z-[80] flex max-w-[calc(100vw-2rem)] items-center gap-3 rounded-xl bg-ink py-3 pl-4 pr-3 text-[14px] text-white shadow-2xl"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-[#ff8a8a]" />
          <span>{message}</span>
          <button onClick={onClose} aria-label="Dismiss" className="grid h-6 w-6 place-items-center rounded-md text-white/60 hover:bg-white/10 hover:text-white">
            <X className="h-3.5 w-3.5" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
