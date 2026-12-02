import React, { useRef, useState } from "react";
import { motion } from "framer-motion";
import { ease } from "./ui";

const RESUME_URL = "/resume.pdf";
const RESUME_FILENAME = "Nikhil_Resume.pdf";

/**
 * A tactile, realistic resume PDF card sitting next to "PDFs" in the hero.
 * Visitors can grab and drag it straight into the dropzone below (or tap it)
 * to start chatting with the maker's resume right away.
 */
export default function DraggableResumePdf({ dropZoneRef, onHoverDropZone, onDropResume, onError }) {
  const [dragging, setDragging] = useState(false);
  const [hasDragged, setHasDragged] = useState(false);
  const [loading, setLoading] = useState(false);
  const moved = useRef(false);

  const isPointOverDropZone = (point) => {
    const el = dropZoneRef?.current;
    if (!el || !point) return false;
    const rect = el.getBoundingClientRect();
    const x = point.x - window.scrollX;
    const y = point.y - window.scrollY;
    const pad = 14;
    return (
      x >= rect.left - pad &&
      x <= rect.right + pad &&
      y >= rect.top - pad &&
      y <= rect.bottom + pad
    );
  };

  const triggerResume = async () => {
    if (loading) return;
    setLoading(true);
    try {
      const res = await fetch(RESUME_URL);
      if (!res.ok) throw new Error("Couldn't load sample resume PDF.");
      const blob = await res.blob();
      const file = new File([blob], RESUME_FILENAME, { type: "application/pdf" });
      onDropResume?.(file);
    } catch (err) {
      onError?.(err.message || "Couldn't load sample resume PDF.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <span className="relative ml-3 inline-flex items-center align-middle sm:ml-5">
      {/* Playful hand-drawn arrow + "drag me!" CTA to the right of the PDF (clear of line 1) */}
      <motion.span
        aria-hidden="true"
        initial={{ opacity: 0, scale: 0.65, x: -8, y: 4, rotate: -10 }}
        animate={
          dragging
            ? { opacity: 0, scale: 0.7, x: 8, y: -4, rotate: 8 }
            : { opacity: 1, scale: 1, x: 0, y: 0, rotate: 0 }
        }
        transition={
          dragging
            ? { duration: 0.16, ease }
            : {
                type: "spring",
                stiffness: 440,
                damping: 18,
                mass: 0.75,
                delay: hasDragged ? 0.22 : 0.72,
              }
        }
        className="pointer-events-none absolute left-[calc(100%+10px)] top-1/2 hidden -translate-y-1/2 select-none sm:flex"
      >
        <motion.span
          animate={dragging ? undefined : { y: [0, -3, 0], rotate: [0, -2, 0] }}
          transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
          className="inline-flex flex-col items-end"
        >
          <motion.span
            initial={{ scale: 0.75, rotate: -8 }}
            animate={dragging ? { scale: 0.8, rotate: 6 } : { scale: 1, rotate: 2 }}
            transition={{
              type: "spring",
              stiffness: 500,
              damping: 16,
              delay: dragging ? 0 : hasDragged ? 0.24 : 0.74,
            }}
            className="translate-x-5 whitespace-nowrap rounded-full bg-sun/95 px-2.5 py-0.5 text-[11.5px] font-bold leading-tight tracking-[-0.01em] text-ink shadow-[0_4px_12px_-3px_rgb(var(--ink)/.2)] ring-1 ring-ink/10"
          >
            drag me!
          </motion.span>
          <motion.svg
            width="64"
            height="28"
            viewBox="0 0 64 28"
            fill="none"
            animate={dragging ? undefined : { x: [0, -3, 0] }}
            transition={{ duration: 1.9, repeat: Infinity, ease: "easeInOut" }}
            className="-ml-2 mr-1 mt-0.5 text-tomato"
          >
            <motion.path
              d="M54 4 C 42 22, 22 23, 6 13"
              stroke="currentColor"
              strokeWidth="2.3"
              strokeLinecap="round"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={dragging ? { pathLength: 0, opacity: 0 } : { pathLength: 1, opacity: 1 }}
              transition={{
                pathLength: { duration: 0.45, ease, delay: dragging ? 0 : hasDragged ? 0.28 : 0.82 },
                opacity: { duration: 0.15, delay: dragging ? 0 : hasDragged ? 0.28 : 0.82 },
              }}
            />
            <motion.path
              d="M9.5 21.6 L 5.5 12.7 L 15.3 12.3"
              stroke="currentColor"
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={dragging ? { pathLength: 0, opacity: 0 } : { pathLength: 1, opacity: 1 }}
              transition={{
                pathLength: { duration: 0.22, ease, delay: dragging ? 0 : hasDragged ? 0.56 : 1.1 },
                opacity: { duration: 0.12, delay: dragging ? 0 : hasDragged ? 0.56 : 1.1 },
              }}
            />
          </motion.svg>
        </motion.span>
      </motion.span>

      {/* Mobile compact badge */}
      <motion.span
        aria-hidden="true"
        initial={{ opacity: 0, scale: 0.65, y: 6 }}
        animate={dragging ? { opacity: 0, scale: 0.75, y: 4 } : { opacity: 1, scale: 1, y: 0 }}
        transition={
          dragging
            ? { duration: 0.15, ease }
            : { type: "spring", stiffness: 460, damping: 18, delay: hasDragged ? 0.22 : 0.72 }
        }
        className="pointer-events-none absolute -bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-sun/95 px-2 py-0.5 text-[10px] font-bold tracking-tight text-ink shadow-sm ring-1 ring-ink/10 sm:hidden"
      >
        drag / tap
      </motion.span>

      {/* Grabbable realistic PDF document */}
      <motion.div
        role="button"
        tabIndex={0}
        aria-label="Drag Nikhil's resume PDF to the dropzone below, or press Enter to chat with it"
        title="Drag me into the dropzone below (or click) to chat with Nikhil's resume"
        drag
        dragSnapToOrigin
        dragElastic={0.18}
        dragMomentum={false}
        whileHover={{ y: -5, rotate: 2, scale: 1.05 }}
        whileDrag={{
          scale: 1.14,
          rotate: -6,
          zIndex: 80,
          boxShadow: "0 30px 55px -14px rgba(20, 17, 15, 0.38)",
        }}
        transition={{ type: "spring", stiffness: 320, damping: 20 }}
        onDragStart={() => {
          moved.current = true;
          setHasDragged(true);
          setDragging(true);
        }}
        onDrag={(_, info) => {
          onHoverDropZone?.(isPointOverDropZone(info.point));
        }}
        onDragEnd={(_, info) => {
          const over = isPointOverDropZone(info.point);
          setDragging(false);
          onHoverDropZone?.(false);
          if (over) {
            triggerResume();
          }
          setTimeout(() => {
            moved.current = false;
          }, 80);
        }}
        onClick={() => {
          if (!moved.current) triggerResume();
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            triggerResume();
          }
        }}
        className={`group relative z-30 inline-block select-none rounded-[12px] outline-none sm:rounded-[14px] ${
          dragging ? "cursor-grabbing" : "cursor-grab"
        }`}
        style={{ touchAction: "none" }}
      >
        {/* Realistic paper sheet */}
        <div
          className="relative h-[74px] w-[58px] rotate-[4deg] overflow-hidden rounded-[12px] border border-ink/[0.09] bg-gradient-to-b from-white via-[#fcfbf8] to-[#f2efe8] p-2 shadow-[0_1px_2px_rgba(20,17,15,0.08),0_12px_24px_-8px_rgba(20,17,15,0.28),0_0_0_1px_rgba(255,255,255,0.8)_inset] sm:h-[92px] sm:w-[72px] sm:rounded-[14px] sm:p-2.5"
        >
          {/* Folded dog-ear corner (top-right) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-0 top-0 h-[14px] w-[14px] sm:h-[18px] sm:w-[18px]"
          >
            {/* Cut-out background triangle */}
            <div
              className="absolute inset-0 bg-[#e6e1d8]"
              style={{ clipPath: "polygon(0 0, 100% 0, 100% 100%)" }}
            />
            {/* Folded flap */}
            <div
              className="absolute inset-0 bg-gradient-to-bl from-[#f7f4ee] to-[#dcd6ca] shadow-[-2px_2px_4px_rgba(20,17,15,0.12)]"
              style={{ clipPath: "polygon(0 0, 0 100%, 100% 100%)" }}
            />
          </div>

          {/* Miniature resume layout lines */}
          <div className="flex flex-col gap-1 sm:gap-1.5">
            {/* Name & title header */}
            <div className="flex items-center gap-1 pr-3">
              <span className="h-2 w-2 shrink-0 rounded-full bg-ink/80 sm:h-2.5 sm:w-2.5" />
              <div className="flex flex-1 flex-col gap-0.5">
                <span className="h-[3px] w-full rounded-full bg-ink/75 sm:h-[3.5px]" />
                <span className="h-[2px] w-3/4 rounded-full bg-ink/30" />
              </div>
            </div>

            <div className="my-0.5 h-px w-full bg-ink/[0.07]" />

            {/* Experience section */}
            <span className="h-[2px] w-4 rounded-full bg-tomato/75" />
            <span className="h-[2px] w-full rounded-full bg-ink/20" />
            <span className="h-[2px] w-[85%] rounded-full bg-ink/15" />

            {/* Skills section */}
            <span className="mt-0.5 h-[2px] w-5 rounded-full bg-sky/75" />
            <span className="h-[2px] w-[90%] rounded-full bg-ink/18" />
          </div>

          {/* Glossy realistic PDF pill */}
          <div
            className="absolute bottom-1.5 left-1.5 right-1.5 flex items-center justify-center rounded-[6px] px-1.5 py-1 shadow-[0_3px_8px_-2px_rgba(211,35,29,0.55),0_1px_0_rgba(255,255,255,0.35)_inset] sm:bottom-2 sm:left-2 sm:right-2 sm:rounded-[7px] sm:px-2 sm:py-1.5"
            style={{
              background: "linear-gradient(180deg, #ff6256 0%, #d3231d 100%)",
            }}
          >
            <span className="text-[8.5px] font-black leading-none tracking-[0.06em] text-white sm:text-[10px]">
              {loading ? "…" : "PDF"}
            </span>
          </div>
        </div>
      </motion.div>
    </span>
  );
}
