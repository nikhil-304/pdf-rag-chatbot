import React, { useRef, useState } from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { AUTHOR, ease } from "./ui";
import { GitHubLogo, LinkedInLogo, XLogo } from "./BrandIcons";

const SOCIALS = [
  {
    key: "linkedin",
    label: "LinkedIn",
    Logo: LinkedInLogo,
    url: AUTHOR.url,
    soft: "bg-sky/[.13] text-[#0a66c2]",
    hover: "hover:bg-[#0a66c2] hover:text-white",
    tilt: -5,
  },
  {
    key: "github",
    label: "GitHub",
    Logo: GitHubLogo,
    url: AUTHOR.github,
    soft: "bg-lilac/[.16] text-ink",
    hover: "hover:bg-ink hover:text-white",
    tilt: 4,
  },
  {
    key: "x",
    label: "X",
    Logo: XLogo,
    url: AUTHOR.x,
    soft: "bg-sun/[.28] text-ink",
    hover: "hover:bg-ink hover:text-white",
    tilt: -4,
  },
].filter((s) => !!s.url);

/**
 * Minimalist, open-canvas creator signature with a Figma-style
 * spring-following multiplayer cursor tag on hover.
 */
export default function CreatorSpotlight({ onPick }) {
  const areaRef = useRef(null);
  const [hovered, setHovered] = useState(false);

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const cx = useSpring(rawX, { stiffness: 300, damping: 26, mass: 0.5 });
  const cy = useSpring(rawY, { stiffness: 300, damping: 26, mass: 0.5 });

  const onMove = (e) => {
    const el = areaRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    rawX.set(e.clientX - r.left);
    rawY.set(e.clientY - r.top);
  };

  return (
    <section id="creator" className="mx-auto max-w-[920px] px-5 pt-28 sm:px-8">
      <div
        ref={areaRef}
        onPointerEnter={(e) => {
          onMove(e);
          setHovered(true);
        }}
        onPointerMove={onMove}
        onPointerLeave={() => setHovered(false)}
        className="relative flex flex-col items-center py-8 text-center"
      >
        {/* Figma-style multiplayer cursor tag that glides with your pointer */}
        <motion.div
          aria-hidden="true"
          style={{ x: cx, y: cy, left: 0, top: 0 }}
          initial={{ opacity: 0, scale: 0.7 }}
          animate={{ opacity: hovered ? 1 : 0, scale: hovered ? 1 : 0.7 }}
          transition={{ duration: 0.18, ease }}
          className="pointer-events-none absolute z-20 hidden -translate-x-1 -translate-y-1 sm:block"
        >
          <svg width="16" height="18" viewBox="0 0 16 18" fill="none" className="drop-shadow-sm">
            <path
              d="M1.5 1.5L14 7.5L8.2 9.4L5.8 15.2L1.5 1.5Z"
              fill="#1f8fff"
              stroke="#fff"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
          </svg>
          <span className="ml-3 -mt-1 inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-sky px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-[0_8px_18px_-6px_rgb(var(--sky)/0.75)]">
            <span className="h-1.5 w-1.5 rounded-full bg-white/90" />
            open to work
          </span>
        </motion.div>

        <motion.p
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, ease }}
          className="text-[13.5px] font-medium tracking-tight text-dim"
        >
          Designed &amp; built by
        </motion.p>

        {/* Masked display reveal */}
        <div className="mt-2 overflow-hidden pb-1">
          <motion.h2
            initial={{ y: "105%" }}
            whileInView={{ y: "0%" }}
            viewport={{ once: true }}
            transition={{ duration: 0.75, ease, delay: 0.06 }}
            className="display text-[clamp(34px,5.2vw,56px)] text-ink"
          >
            {AUTHOR.name}
          </motion.h2>
        </div>

        {/* Playful tilted social stickers + subtle upload link */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.65, ease, delay: 0.16 }}
          className="mt-6 flex flex-wrap items-center justify-center gap-2.5"
        >
          {SOCIALS.map(({ key, label, Logo: Icon, url, soft, hover, tilt }) => (
            <motion.a
              key={key}
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${AUTHOR.name} on ${label}`}
              title={label}
              initial={{ rotate: tilt }}
              whileHover={{ y: -4, rotate: 0, scale: 1.08 }}
              whileTap={{ scale: 0.92 }}
              transition={{ type: "spring", stiffness: 420, damping: 16 }}
              className={`grid h-11 w-11 place-items-center rounded-[15px] shadow-[0_6px_16px_-10px_rgb(var(--ink)/0.3)] transition-colors duration-200 ${soft} ${hover}`}
            >
              <Icon />
            </motion.a>
          ))}

          {onPick && (
            <motion.button
              type="button"
              onClick={onPick}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.96 }}
              transition={{ type: "spring", stiffness: 400, damping: 20 }}
              className="btn ml-1.5 !h-11 !px-4 !text-[13.5px]"
            >
              Upload a PDF
              <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2.3} />
            </motion.button>
          )}
        </motion.div>
      </div>
    </section>
  );
}
