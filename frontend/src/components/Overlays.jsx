import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowDown, AlertCircle, X } from "lucide-react";
import { spring } from "./ui";
export { IngestOverlay } from "./IngestLoader";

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

/** Dismissible error toast. */
export function Toast({ message, onClose }) {
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(onClose, 6000);
    return () => clearTimeout(t);
  }, [message, onClose]);

  if (typeof document === "undefined") return null;

  // A full-width flex row centres the toast. (`left-1/2` + a transform sizes the box from only the half of the
  // screen to the right of centre, which squeezed long messages into a narrow, tall strip on phones.)
  return createPortal(
    <div
      className="pointer-events-none fixed inset-x-0 bottom-0 z-[80] flex justify-center px-4"
      style={{ paddingBottom: "max(1.5rem, env(safe-area-inset-bottom))" }}
    >
      <AnimatePresence>
        {message && (
          <motion.div
            role="alert"
            initial={{ y: 40, opacity: 0, scale: 0.96 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 20, opacity: 0 }}
            transition={spring}
            className="pointer-events-auto flex w-fit max-w-[min(34rem,100%)] items-start gap-3 rounded-xl bg-ink py-3 pl-4 pr-3 text-[14px] leading-snug text-white shadow-2xl"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#ff8a8a]" />
            <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{message}</span>
            <button onClick={onClose} aria-label="Dismiss" className="-mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-md text-white/60 hover:bg-white/10 hover:text-white">
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>,
    document.body
  );
}
