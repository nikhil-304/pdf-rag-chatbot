import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, FileText, ArrowDown, AlertCircle, X } from "lucide-react";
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

const STEPS = ["Reading pages", "Splitting into passages", "Building the search index"];

/** Shown while the backend works: the document is "scanned" and the steps tick off. */
export function IngestOverlay({ file }) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length)), 950);
    return () => clearInterval(t);
  }, []);

  return (
    <motion.div
      className="fixed inset-0 z-[70] grid place-items-center bg-bg/75 p-4 backdrop-blur-2xl"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
    >
      <motion.div
        initial={{ y: 30, scale: 0.94, opacity: 0 }}
        animate={{ y: 0, scale: 1, opacity: 1 }}
        transition={{ ...spring, delay: 0.05 }}
        className="w-full max-w-[400px] rounded-[24px] bg-white p-6 shadow-[0_0_0_1px_rgb(var(--ink)/.07),0_60px_120px_-30px_rgb(var(--ink)/.4)]"
      >
        <div className="flex items-center gap-4">
          {/* page being scanned */}
          <div className="relative h-[84px] w-[66px] shrink-0 overflow-hidden rounded-lg bg-paper shadow-[0_0_0_1px_rgb(var(--ink)/.08)]">
            <div className="space-y-[5px] p-2.5">
              <div className="h-[5px] w-8 rounded-full bg-ink/70" />
              {[100, 92, 96, 70, 100, 84, 60].map((w, i) => (
                <div key={i} className="h-[3px] rounded-full bg-ink/15" style={{ width: `${w}%` }} />
              ))}
            </div>
            <motion.div
              className="absolute inset-x-0 h-8 bg-gradient-to-b from-transparent via-accent/35 to-transparent"
              animate={{ y: [-32, 90] }}
              transition={{ duration: 1.3, repeat: Infinity, ease: "easeInOut" }}
            />
            <motion.div
              className="absolute inset-x-0 h-[2px] bg-accent"
              animate={{ y: [0, 84] }}
              transition={{ duration: 1.3, repeat: Infinity, ease: "easeInOut" }}
            />
          </div>
          <div className="min-w-0">
            <p className="truncate text-[15px] font-semibold tracking-[-0.01em]">{file?.name}</p>
            <p className="tnum mt-0.5 text-[12.5px] text-dim">{file ? formatBytes(file.size) : ""} · PDF</p>
          </div>
        </div>

        <div className="mt-6 space-y-3">
          {STEPS.map((s, i) => {
            const done = step > i;
            const active = step === i;
            return (
              <motion.div
                key={s}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: done || active ? 1 : 0.4, x: 0 }}
                transition={{ delay: 0.15 + i * 0.08 }}
                className="flex items-center gap-3 text-[14px]"
              >
                <span className="grid h-5 w-5 place-items-center">
                  {done ? (
                    <motion.span
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ type: "spring", stiffness: 500, damping: 18 }}
                      className="grid h-5 w-5 place-items-center rounded-full bg-ok text-white"
                    >
                      <Check className="h-3 w-3" strokeWidth={3.5} />
                    </motion.span>
                  ) : active ? (
                    <span className="h-4 w-4 rounded-full border-2 border-ink/15 border-t-accent [animation:spin_.8s_linear_infinite]" />
                  ) : (
                    <span className="h-2 w-2 rounded-full bg-ink/15" />
                  )}
                </span>
                <span className={active ? "font-medium" : done ? "text-dim" : "text-faint"}>{s}</span>
              </motion.div>
            );
          })}
        </div>

        <div className="mt-6 h-1 overflow-hidden rounded-full bg-ink/[.07]">
          <motion.div
            className="h-full rounded-full bg-accent"
            initial={{ width: "4%" }}
            animate={{ width: `${Math.min(100, 8 + step * 30)}%` }}
            transition={{ duration: 0.9, ease }}
          />
        </div>
      </motion.div>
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
