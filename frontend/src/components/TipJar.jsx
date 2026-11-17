import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Copy, Heart } from "lucide-react";
import { tipConfig } from "../ads";

/** A small, quiet "support this project" row. Renders nothing until a tip URL or UPI ID is configured. */
export default function TipJar() {
  const { url, upi } = tipConfig();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const wrap = useRef(null);

  useEffect(() => {
    if (!open) return;
    const close = (e) => !wrap.current?.contains(e.target) && setOpen(false);
    window.addEventListener("pointerdown", close);
    return () => window.removeEventListener("pointerdown", close);
  }, [open]);

  if (!url && !upi) return null;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(upi);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard blocked: the ID is shown on screen anyway */
    }
  };

  const base = "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12.5px] font-semibold transition-colors";

  return (
    <div ref={wrap} className="relative mt-2 flex items-center justify-center gap-2 text-[12.5px] text-faint">
      <span>Free to use. Like it?</span>
      {url && (
        <a href={url} target="_blank" rel="noopener noreferrer" className={`${base} bg-pink/15 text-ink hover:bg-pink/25`}>
          <Heart className="h-3.5 w-3.5 text-pink" fill="currentColor" strokeWidth={0} />
          Support the project
        </a>
      )}
      {upi && (
        <button onClick={() => setOpen((v) => !v)} aria-expanded={open} className={`${base} bg-ink/[.06] text-ink hover:bg-ink/10`}>
          Tip via UPI
        </button>
      )}

      <AnimatePresence>
        {open && upi && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.97, transition: { duration: 0.12 } }}
            transition={{ type: "spring", stiffness: 420, damping: 28 }}
            style={{ transformOrigin: "50% 100%" }}
            className="absolute bottom-full z-20 mb-2 w-[260px] rounded-2xl bg-white p-3 text-left text-ink shadow-[0_0_0_1px_rgb(var(--ink)/.08),0_24px_40px_-14px_rgb(var(--ink)/.5)]"
          >
            <p className="text-[12px] font-semibold uppercase tracking-[.14em] text-faint">UPI ID</p>
            <div className="mt-1.5 flex items-center gap-2">
              <code className="min-w-0 flex-1 truncate rounded-lg bg-ink/[.05] px-2.5 py-1.5 text-[13px]">{upi}</code>
              <button onClick={copy} aria-label="Copy UPI ID" className="grid h-8 w-8 place-items-center rounded-lg bg-ink text-white">
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              </button>
            </div>
            <a href={`upi://pay?pa=${encodeURIComponent(upi)}&pn=PDFChat&cu=INR`} className="mt-2 block text-center text-[12.5px] font-semibold text-sky">
              Open in my UPI app (phone)
            </a>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
