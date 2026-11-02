import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ease } from "./ui";

/**
 * "anything" in lots of languages. `tight` keeps the headline's negative
 * letter-spacing for Latin/Greek/Cyrillic; scripts that join or stack their
 * letters (Devanagari, Arabic, Thai…) must not be tracked.
 */
const WORDS = [
  { t: "anything", lang: "en", tight: true },
  { t: "tout", lang: "fr", tight: true },
  { t: "कुछ भी", lang: "hi" },
  { t: "lo que sea", lang: "es", tight: true },
  { t: "alles", lang: "de", tight: true },
  { t: "なんでも", lang: "ja", p: "。" },
  { t: "무엇이든", lang: "ko" },
  { t: "任何事", lang: "zh", p: "。" },
  { t: "أي شيء", lang: "ar", rtl: true },
  { t: "tudo", lang: "pt", tight: true },
  { t: "tutto", lang: "it", tight: true },
  { t: "что угодно", lang: "ru", tight: true },
  { t: "her şey", lang: "tr", tight: true },
  { t: "যেকোনো কিছু", lang: "bn" },
  { t: "எதையும்", lang: "ta" },
  { t: "ఏదైనా", lang: "te" },
  { t: "काहीही", lang: "mr" },
  { t: "کچھ بھی", lang: "ur", rtl: true },
  { t: "alles", lang: "nl", tight: true },
  { t: "allt", lang: "sv", tight: true },
  { t: "οτιδήποτε", lang: "el", tight: true },
  { t: "כל דבר", lang: "he", rtl: true },
  { t: "อะไรก็ได้", lang: "th" },
  { t: "mọi thứ", lang: "vi", tight: true },
  { t: "apa saja", lang: "id", tight: true },
  { t: "chochote", lang: "sw", tight: true },
  { t: "wszystko", lang: "pl", tight: true },
  { t: "будь-що", lang: "uk", tight: true },
  { t: "هر چیزی", lang: "fa", rtl: true },
  { t: "ਕੁਝ ਵੀ", lang: "pa" },
  { t: "કંઈપણ", lang: "gu" },
  { t: "mitä vain", lang: "fi", tight: true },
  { t: "cokoli", lang: "cs", tight: true },
];

const HOLD_MS = 2400;

export default function CyclingWord() {
  const [i, setI] = useState(0);
  const [cycled, setCycled] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let t;
    const next = () => {
      setI((n) => (n + 1) % WORDS.length);
      setCycled(true);
      t = setTimeout(next, HOLD_MS);
    };
    t = setTimeout(next, 3400); // let the intro play first
    return () => clearTimeout(t);
  }, []);

  const w = WORDS[i];

  return (
    // Words are stacked in one grid cell and crossfade where they stand: no
    // sliding, and each word stays centred on the same point.
    <span className="relative inline-grid place-items-center align-baseline">
      <span className="sr-only">anything.</span>
      <AnimatePresence mode="sync" initial={false}>
        <motion.span
          key={w.lang + w.t}
          aria-hidden="true"
          lang={w.lang}
          dir={w.rtl ? "rtl" : "ltr"}
          className="lang-word relative col-start-1 row-start-1 leading-[1.14]"
          style={w.tight ? undefined : { letterSpacing: "0" }}
          initial={{ opacity: 0, scale: 0.94, filter: "blur(12px)" }}
          animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
          exit={{ opacity: 0, scale: 1.05, filter: "blur(12px)" }}
          transition={{ duration: 0.55, ease }}
        >
          {w.t}
          {w.p || "."}
          <svg viewBox="0 0 300 18" preserveAspectRatio="none" className="pointer-events-none absolute -bottom-1 left-0 h-[0.16em] w-full" fill="none">
            <motion.path
              d="M3 12 C 30 2, 50 2, 75 9 S 120 16, 150 8 S 200 1, 225 8 S 275 14, 297 6"
              stroke="rgb(var(--tomato))"
              strokeWidth="6"
              strokeLinecap="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.9, ease, delay: cycled ? 0.3 : 1 }}
            />
          </svg>
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
