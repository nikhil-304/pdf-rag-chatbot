import React, { useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, FileText, X, AlertCircle, Plus } from "lucide-react";
import config from "../config";
import { ease, formatBytes } from "./ui";

/** The dropzone's icon: a PDF sheet that tilts and lifts when you hover. */
function PdfSheet({ instant = false }) {
  return (
    <motion.div
      layoutId="upload-pdf-icon"
      initial={instant ? { opacity: 0, scale: 0.9 } : { opacity: 0, y: 18, scale: 0.82 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{
        layout: { duration: 0.65, ease },
        type: "spring",
        stiffness: 220,
        damping: 24,
        delay: instant ? 0 : 0.66,
      }}
      className="relative mb-5"
    >
      <div className="relative grid h-[80px] w-[64px] -rotate-[5deg] place-items-center rounded-[18px] bg-white shadow-[0_0_0_1px_rgb(var(--ink)/.08),0_18px_30px_-12px_rgb(var(--ink)/.4)] transition-transform duration-500 [transition-timing-function:var(--spring)] group-hover:-translate-y-2 group-hover:-rotate-[10deg]">
        <span className="absolute left-3 top-3.5 h-1.5 w-7 rounded-full bg-ink/15" />
        <span className="absolute left-3 top-[26px] h-1.5 w-5 rounded-full bg-ink/15" />
        <motion.span
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 380, damping: 16, delay: instant ? 0.05 : 0.78 }}
          className="mt-7 rounded-lg bg-tomato px-2 py-1 text-[13px] font-extrabold leading-none tracking-tight text-white"
        >
          PDF
        </motion.span>
      </div>
      <motion.span
        initial={{ scale: 0, rotate: -90, opacity: 0 }}
        animate={{ scale: 1, rotate: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 420, damping: 16, delay: instant ? 0.1 : 0.88 }}
        className="absolute -right-3 -top-2 grid h-7 w-7 place-items-center rounded-full bg-ink text-white shadow-lg transition-transform duration-500 [transition-timing-function:var(--spring)] group-hover:rotate-90"
      >
        <Plus className="h-4 w-4" strokeWidth={3} />
      </motion.span>
    </motion.div>
  );
}

/**
 * The hero's main call to action. Choosing a file shows a confirm card with
 * "Start chatting"; dropping a file anywhere on the page skips straight to it.
 */
export default function PdfUpload({ validate, onStart, zoneRef, externalHover = false }) {
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const [interacted, setInteracted] = useState(false);
  const input = useRef(null);
  const internalZone = useRef(null);
  const zone = zoneRef || internalZone;

  const choose = (f) => {
    if (!f) return;
    const err = validate(f);
    if (err) {
      setError(err);
      return;
    }
    setInteracted(true);
    setError("");
    setFile(f);
  };

  const reset = () => {
    setInteracted(true);
    setFile(null);
    setError("");
    if (input.current) input.current.value = "";
  };

  return (
    <div className="mx-auto w-full max-w-[560px]">
      <motion.div
        ref={zone}
        layout
        animate={externalHover && !file ? { scale: 1.02, y: -4 } : { scale: 1, y: 0 }}
        whileHover={!file ? { y: -4, rotate: -0.4 } : {}}
        transition={{
          layout: { duration: 0.65, ease },
          type: "spring",
          stiffness: 240,
          damping: 22,
        }}
        className={`dropzone overflow-hidden ${!file ? "is-idle" : ""} ${
          externalHover && !file ? "is-hovered ring-4 ring-sky/20" : ""
        }`}
        onPointerMove={(e) => {
          const r = zone.current.getBoundingClientRect();
          zone.current.style.setProperty("--mx", `${e.clientX - r.left}px`);
          zone.current.style.setProperty("--my", `${e.clientY - r.top}px`);
        }}
      >
        <input ref={input} type="file" accept="application/pdf,.pdf" className="hidden" onChange={(e) => choose(e.target.files?.[0])} />

        <AnimatePresence mode="popLayout" initial={false}>
          {!file ? (
            <motion.button
              key="idle"
              type="button"
              onClick={() => input.current?.click()}
              initial={{ opacity: 0, scale: 0.96, filter: "blur(6px)" }}
              animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
              exit={{ opacity: 0, scale: 0.96, filter: "blur(6px)" }}
              transition={{ duration: 0.45, ease }}
              className="group relative z-10 flex w-full flex-col items-center overflow-hidden rounded-[inherit] px-8 pb-9 pt-10 text-center"
            >
              {/* One-time light sweep across the upload card on load */}
              {!interacted && (
                <motion.span
                  aria-hidden="true"
                  initial={{ x: "-120%", opacity: 0 }}
                  animate={{ x: "220%", opacity: [0, 0.55, 0] }}
                  transition={{ duration: 1.05, ease, delay: 0.82 }}
                  className="pointer-events-none absolute inset-y-0 left-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/70 to-transparent"
                />
              )}
              <PdfSheet instant={interacted} />
              <motion.p
                initial={{ opacity: 0, y: 8, filter: "blur(6px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                transition={{ duration: interacted ? 0.5 : 0.65, ease, delay: interacted ? 0.1 : 0.74 }}
                className="display text-[27px] leading-none"
              >
                {externalHover ? "Drop Nikhil's Resume" : "Drop a PDF here"}
              </motion.p>
              <motion.p
                initial={{ opacity: 0, y: 6, filter: "blur(4px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                transition={{ duration: interacted ? 0.5 : 0.65, ease, delay: interacted ? 0.16 : 0.82 }}
                className="mt-3 text-[14.5px] text-dim"
              >
                {externalHover ? (
                  <span className="font-semibold text-sky">Release to start chatting with it</span>
                ) : (
                  <>
                    or <span className="font-semibold text-ink underline decoration-sky decoration-2 underline-offset-4">browse files</span>
                    <span className="mx-2 text-faint">·</span>up to {config.MAX_FILE_SIZE / 1024 / 1024} MB
                  </>
                )}
              </motion.p>
            </motion.button>
          ) : (
            <motion.div
              key="file"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, scale: 0.96, filter: "blur(6px)" }}
              transition={{ duration: 0.45, ease }}
              className="relative z-10 w-full px-6 pb-7 pt-8 sm:px-9"
            >
              <div className="flex items-center gap-3.5">
                <motion.div
                  layoutId="upload-pdf-icon"
                  transition={{ duration: 0.65, ease }}
                  className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-tomato/10 text-tomato"
                >
                  <FileText className="h-6 w-6" strokeWidth={1.8} />
                </motion.div>
                <motion.div
                  initial={{ opacity: 0, x: 10, filter: "blur(6px)" }}
                  animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
                  transition={{ duration: 0.55, ease, delay: 0.16 }}
                  className="min-w-0 flex-1 text-left"
                >
                  <p className="truncate text-[15.5px] font-semibold">{file.name}</p>
                  <p className="tnum text-[12.5px] text-dim">{formatBytes(file.size)} · PDF</p>
                </motion.div>
                <motion.button
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.4, ease, delay: 0.22 }}
                  onClick={reset}
                  aria-label="Remove file"
                  className="grid h-9 w-9 place-items-center rounded-full text-dim transition-colors hover:bg-ink/[.07] hover:text-ink"
                >
                  <X className="h-4 w-4" />
                </motion.button>
              </div>
              <motion.button
                onClick={() => onStart(file)}
                initial={{ opacity: 0, y: 12, filter: "blur(6px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                transition={{ duration: 0.6, ease, delay: 0.24 }}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.97 }}
                className="btn btn-ink mt-6 !h-12 w-full !text-[15px]"
              >
                Start chatting
                <ArrowRight className="h-4 w-4" strokeWidth={2.4} />
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mt-4 flex items-start gap-2.5 rounded-2xl bg-tomato/10 px-4 py-3 text-left text-[14px] font-medium text-tomato"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            {error}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
