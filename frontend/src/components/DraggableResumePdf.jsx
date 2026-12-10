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
    <span className="relative -my-2 ml-3.5 inline-flex items-center align-middle sm:my-0 sm:ml-5">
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
        className="pointer-events-none absolute left-[calc(100%+10px)] top-1/2 flex -translate-y-1/2 select-none"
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
            className="translate-x-5 max-[359px]:translate-x-0 whitespace-nowrap rounded-full bg-sun/95 px-2.5 py-0.5 text-[11.5px] font-bold leading-tight tracking-[-0.01em] text-ink shadow-[0_4px_12px_-3px_rgb(var(--ink)/.2)] ring-1 ring-ink/10"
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
        <motion.div
          initial={{ opacity: 0, y: -26, scale: 1.24, rotate: -12 }}
          animate={{ opacity: 1, y: 0, scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 260, damping: 18, mass: 0.85, delay: 0.42 }}
          className="relative"
        >
        {/* soft contact shadow so the object sits on the page */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-3 left-1 right-0 h-3 rotate-[4deg] rounded-[50%] bg-ink/30 blur-[7px]"
        />

        {/* 3D white document: thick extruded edge (stacked drop-shadows), lit fold, page lines */}
        <svg
          viewBox="0 0 60 74"
          aria-hidden="true"
          className="relative block h-[58px] w-[46px] rotate-[4deg] overflow-visible sm:h-[92px] sm:w-[72px]"
          style={{
            filter:
              "drop-shadow(1px 1px 0 #e6e1d7) drop-shadow(1px 1px 0 #dcd6ca) drop-shadow(1px 1px 0 #d1cbbd) drop-shadow(1px 1px 0 #c6bfaf) drop-shadow(1px 1px 0 #bab3a2) drop-shadow(0 8px 9px rgba(20,17,15,0.28))",
          }}
        >
          <defs>
            <linearGradient id="dp-paper" x1="0" y1="0" x2="0.4" y2="1">
              <stop offset="0" stopColor="#ffffff" />
              <stop offset="0.6" stopColor="#fbf9f5" />
              <stop offset="1" stopColor="#eeeae1" />
            </linearGradient>
            <linearGradient id="dp-fold" x1="1" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#ffffff" />
              <stop offset="1" stopColor="#ddd7ca" />
            </linearGradient>
          </defs>

          {/* sheet */}
          <path d="M9 2h31l18 18v45a7 7 0 0 1-7 7H9a7 7 0 0 1-7-7V9a7 7 0 0 1 7-7z" fill="url(#dp-paper)" />
          <path d="M9 2h31l18 18v45a7 7 0 0 1-7 7H9a7 7 0 0 1-7-7V9a7 7 0 0 1 7-7z" fill="none" stroke="#14110f" strokeOpacity="0.08" strokeWidth="0.8" />

          {/* folded corner */}
          <path d="M40 2v11a7 7 0 0 0 7 7h11z" fill="url(#dp-fold)" />
          <path d="M40 13a7 7 0 0 0 7 7h11" fill="none" stroke="#14110f" strokeOpacity="0.14" strokeWidth="0.8" />

          {/* page content: heading, accent, text */}
          <rect x="10" y="12" width="20" height="3.4" rx="1.7" fill="#14110f" fillOpacity="0.78" />
          <rect x="10" y="18" width="11" height="2.2" rx="1.1" fill="#e3342f" fillOpacity="0.8" />
          <rect x="10" y="25" width="40" height="2.2" rx="1.1" fill="#14110f" fillOpacity="0.17" />
          <rect x="10" y="30" width="34" height="2.2" rx="1.1" fill="#14110f" fillOpacity="0.14" />
          <rect x="10" y="35" width="38" height="2.2" rx="1.1" fill="#14110f" fillOpacity="0.11" />
        </svg>

        {/* raised red PDF tag, sticking out over the left edge like a file-type label */}
        <div
          className="absolute -left-[6px] bottom-[10px] flex rotate-[4deg] items-center justify-center rounded-[5px] px-1.5 py-[2px] shadow-[inset_0_1px_0_rgba(255,255,255,0.55),inset_0_-2px_0_rgba(110,12,8,0.28),1px_1px_0_#b81d17,2px_2px_0_#a81914,3px_3px_0_#981510,4px_4px_0_#88110d,2px_9px_10px_-2px_rgba(211,35,29,0.5)] sm:-left-[9px] sm:bottom-[18px] sm:rounded-[6px] sm:px-2.5 sm:py-1"
          style={{ background: "linear-gradient(180deg, #ff6b5e 0%, #e5352e 55%, #d3231d 100%)" }}
        >
          <span className="text-[9.5px] font-black leading-none tracking-[0.04em] text-white [text-shadow:0_1px_0_rgba(110,12,8,0.5)] sm:text-[14px]">{loading ? "…" : "PDF"}</span>
        </div>
        </motion.div>
      </motion.div>
    </span>
  );
}
