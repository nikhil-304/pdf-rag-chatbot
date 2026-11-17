import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, EyeOff, Info, MoreHorizontal } from "lucide-react";
import { pickAd, trackAd } from "../ads";
import { ease } from "./ui";

/** Illustration for the left side. No external images: a tinted scene with the brand's icon and a few floating shapes. */
function Art({ ad }) {
  const { Icon, tone } = ad;
  return (
    <div className={`stage-${tone} relative w-[104px] shrink-0 overflow-hidden sm:w-[132px]`}>
      <span className="absolute -left-4 -top-4 h-20 w-20 rounded-full bg-white/35" />
      <span className="absolute -bottom-6 -right-5 h-24 w-24 rounded-full bg-white/30" />
      <motion.span
        initial={{ scale: 0.6, rotate: -14, opacity: 0 }}
        animate={{ scale: 1, rotate: -6, opacity: 1 }}
        transition={{ type: "spring", stiffness: 220, damping: 14, delay: 0.25 }}
        className="absolute inset-0 grid place-items-center"
      >
        <span className="grid h-[58px] w-[58px] place-items-center rounded-2xl bg-white shadow-[0_14px_24px_-12px_rgb(var(--ink)/.55)]" style={{ color: `rgb(var(--${tone}))` }}>
          <Icon className="h-7 w-7" strokeWidth={2} />
        </span>
      </motion.span>
      {/* one light sweep when it appears */}
      <motion.span
        initial={{ x: "-120%" }}
        animate={{ x: "220%" }}
        transition={{ duration: 1.1, ease, delay: 0.5 }}
        className="absolute inset-y-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/60 to-transparent"
      />
    </div>
  );
}

/**
 * The sponsored card that sits under the LAST answer. Always labelled "Ad".
 * The menu explains why it is shown and lets people hide it.
 */
export default function AdCard({ question, onShown }) {
  const [ad] = useState(() => pickAd(question));
  const [menu, setMenu] = useState(false);
  const [why, setWhy] = useState(false);
  const [hidden, setHidden] = useState(false);
  const wrap = useRef(null);

  useEffect(() => {
    trackAd("impression", ad);
    onShown?.();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!menu) return;
    const close = (e) => !wrap.current?.contains(e.target) && setMenu(false);
    window.addEventListener("pointerdown", close);
    return () => window.removeEventListener("pointerdown", close);
  }, [menu]);

  const BrandIcon = ad.Icon;

  return (
    <AnimatePresence>
      {!hidden && (
        <motion.aside
          key={ad.id}
          ref={wrap}
          aria-label="Sponsored"
          initial={{ opacity: 0, y: 26, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, height: 0, marginTop: 0, scale: 0.97, transition: { duration: 0.35, ease } }}
          transition={{ type: "spring", stiffness: 240, damping: 22 }}
          className="relative mt-4"
        >
          <div className="group relative flex overflow-hidden rounded-[20px] bg-white shadow-[0_0_0_1px_rgb(var(--ink)/.09),0_20px_32px_-24px_rgb(var(--ink)/.45)] transition-shadow duration-300 hover:shadow-[0_0_0_1px_rgb(var(--ink)/.14),0_24px_36px_-22px_rgb(var(--ink)/.5)]">
            <Art ad={ad} />
            <a
              href={ad.url}
              target="_blank"
              rel="sponsored noopener noreferrer"
              onClick={() => trackAd("click", ad)}
              className="flex min-w-0 flex-1 flex-col justify-center gap-1 py-3.5 pl-4 pr-12"
            >
              <span className="flex items-center gap-2">
                <span className="grid h-[22px] w-[22px] shrink-0 place-items-center rounded-full bg-ink text-white">
                  <BrandIcon className="h-3 w-3" strokeWidth={2.4} />
                </span>
                <span className="truncate text-[13.5px] font-medium text-ink/80">{ad.brand}</span>
                <span className="rounded-full bg-ink/[.07] px-2 py-[2px] text-[11.5px] font-semibold text-dim">Ad</span>
              </span>
              <span className="text-[15.5px] font-semibold leading-tight tracking-[-0.01em]">{ad.title}</span>
              <span className="line-clamp-2 text-[13.5px] leading-snug text-dim">{ad.body}</span>
              <span className="mt-1 inline-flex w-fit items-center gap-1 text-[13px] font-semibold text-sky">
                {ad.cta}
                <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" strokeWidth={2.6} />
              </span>
            </a>

            <button
              onClick={() => setMenu((v) => !v)}
              aria-label="Ad options"
              aria-expanded={menu}
              className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full text-faint transition-colors hover:bg-ink/[.07] hover:text-ink"
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>
          </div>

          <AnimatePresence>
            {menu && (
              <motion.div
                initial={{ opacity: 0, y: -6, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.97, transition: { duration: 0.12 } }}
                transition={{ type: "spring", stiffness: 420, damping: 28 }}
                style={{ transformOrigin: "100% 0%" }}
                className="absolute right-2 top-11 z-20 w-[250px] rounded-2xl bg-white p-1.5 text-[13.5px] shadow-[0_0_0_1px_rgb(var(--ink)/.08),0_24px_40px_-14px_rgb(var(--ink)/.5)]"
              >
                <button onClick={() => setWhy((v) => !v)} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left font-medium hover:bg-ink/[.05]">
                  <Info className="h-4 w-4 text-faint" /> Why am I seeing this?
                </button>
                {why && (
                  <p className="px-3 pb-2 pt-0.5 text-[12.5px] leading-snug text-dim">
                    This is a sponsored suggestion. It was matched to the topic of your question, in your browser. Nothing from your PDF is shared with advertisers.
                  </p>
                )}
                <button
                  onClick={() => {
                    trackAd("hide", ad);
                    setHidden(true);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left font-medium hover:bg-ink/[.05]"
                >
                  <EyeOff className="h-4 w-4 text-faint" /> Hide this ad
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
