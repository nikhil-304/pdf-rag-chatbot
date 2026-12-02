import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ArrowUp, ArrowUpRight } from "lucide-react";
import { Heart } from "./Mascots";
import { GitHubLogo, LinkedInLogo, XLogo } from "./BrandIcons";
import { Wordmark, Logo, AUTHOR, useInView, scrollToHash } from "./ui";

const GO = [
  { label: "Upload a PDF", to: "pick" },
  { label: "Features", to: "#features" },
  { label: "How it works", to: "#how" },
];

/* the footer as the "document properties" of the page you just read */
const PROPS = [
  ["Title", "PDFChat"],
  ["Producer", "React + Flask"],
  ["Answers by", "Google Gemini"],
  ["Retrieval", "TF‑IDF"],
  ["Max size", "10 MB"],
];

const SOCIALS = [
  { label: "LinkedIn", Icon: LinkedInLogo, url: AUTHOR.url, tint: "bg-sky/[.13] text-[#0a66c2]", tilt: -5 },
  { label: "GitHub", Icon: GitHubLogo, url: AUTHOR.github, tint: "bg-lilac/[.16] text-ink", tilt: 4 },
  { label: "X", Icon: XLogo, url: AUTHOR.x, tint: "bg-sun/[.28] text-ink", tilt: -4 },
].filter((s) => !!s.url);

const Head = ({ children }) => <h4 className="text-[12.5px] font-semibold uppercase tracking-[0.1em] text-faint">{children}</h4>;

/* link with a short highlighter swipe, like marking a line in a PDF */
const Marker = ({ children }) => (
  <span className="bg-[linear-gradient(rgb(var(--hl)/.75),rgb(var(--hl)/.75))] bg-[length:0%_45%] bg-left-bottom bg-no-repeat transition-[background-size] duration-300 ease-out group-hover:bg-[length:100%_45%]">
    {children}
  </span>
);

const WHO = ["Who cooked this website?", "Who's the chef behind this?", "Who built this thing?"];

/* types a line, holds it, deletes it, moves on */
function useTypewriter(list, active) {
  const [text, setText] = useState("");
  useEffect(() => {
    if (!active) return;
    let i = 0;
    let c = 0;
    let dir = 1;
    let timer;
    const tick = () => {
      const w = list[i];
      c += dir;
      setText(w.slice(0, c));
      let d = dir > 0 ? 55 : 24;
      if (dir > 0 && c === w.length) {
        dir = -1;
        d = 2000;
      } else if (dir < 0 && c === 0) {
        dir = 1;
        i = (i + 1) % list.length;
        d = 400;
      }
      timer = setTimeout(tick, d);
    };
    timer = setTimeout(tick, 500);
    return () => clearTimeout(timer);
  }, [active, list]);
  return text;
}

/* same look as the chat composer inside the app; click to meet whoever made the site */
function WhoBar() {
  const ref = useRef(null);
  const inView = useInView(ref);
  const text = useTypewriter(WHO, inView);
  return (
    <div ref={ref} className="mt-6 max-w-[380px]">
      <motion.button
        onClick={() => scrollToHash("#creator")}
        whileHover={{ y: -2 }}
        transition={{ type: "spring", stiffness: 400, damping: 22 }}
        aria-label="Who built this website? Jump to the creator"
        className="flex w-full items-center gap-2 rounded-[28px] bg-white p-2 text-left shadow-[0_0_0_1px_rgb(var(--ink)/.08),0_24px_40px_-22px_rgb(var(--ink)/.4)]"
      >
        <span className="ml-2 shrink-0">
          <Logo size={26} />
        </span>
        <span className="min-w-0 flex-1 truncate px-1.5 text-[15.5px] text-ink/80">
          <span className="caret">{text}</span>
          {!text && <span className="invisible">.</span>}
        </span>
        <span className="bubble-me grid h-11 w-11 shrink-0 place-items-center rounded-full text-white shadow-[0_10px_18px_-8px_rgba(10,123,255,.8)]">
          <ArrowUp className="h-[18px] w-[18px]" strokeWidth={2.8} />
        </span>
      </motion.button>
    </div>
  );
}

export default function Footer({ onPick }) {
  const pick = onPick || (() => scrollToHash("#top"));

  return (
    <footer className="relative mt-24 border-t border-dashed border-ink/[.18]">
      {/* perforation notch */}
      <span className="absolute -top-[9px] left-1/2 h-[18px] w-[18px] -translate-x-1/2 rounded-full bg-bg shadow-[inset_0_0_0_1px_rgb(var(--ink)/.12)]" aria-hidden />

      <div className="mx-auto max-w-[1200px] px-5 pt-16 sm:px-8">
        <div className="grid gap-12 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.3fr)_repeat(3,minmax(0,1fr))]">
          {/* brand */}
          <div className="min-w-0">
            <Wordmark size={32} />
            <p className="mt-4 max-w-[34ch] text-[15.5px] leading-snug text-dim [overflow-wrap:anywhere]">
              Upload a PDF, ask it anything, and see exactly which page the answer came from.
            </p>
            <WhoBar />
          </div>

          {/* go */}
          <nav aria-label="Product" className="min-w-0">
            <Head>Product</Head>
            <ul className="mt-5 space-y-3">
              {GO.map((l) => (
                <li key={l.label}>
                  <a
                    href={l.to === "pick" ? "#top" : l.to}
                    onClick={(e) => {
                      e.preventDefault();
                      l.to === "pick" ? pick() : scrollToHash(l.to);
                    }}
                    className="group inline-block text-[15.5px] font-medium text-ink/80 [overflow-wrap:anywhere] hover:text-ink"
                  >
                    <Marker>{l.label}</Marker>
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          {/* document properties */}
          <div className="min-w-0">
            <Head>Properties</Head>
            <dl className="mt-5">
              {PROPS.map(([k, v]) => (
                <div key={k} className="flex items-baseline justify-between gap-4 border-b border-dashed border-ink/[.12] py-2 first:pt-0 last:border-0">
                  <dt className="shrink-0 text-[13px] text-faint">{k}</dt>
                  <dd className="min-w-0 text-right text-[14px] font-medium text-ink/80 [overflow-wrap:anywhere]">{v}</dd>
                </div>
              ))}
            </dl>
          </div>

          {/* maker */}
          <div className="min-w-0">
            <Head>Author</Head>
            <a href={AUTHOR.url} target="_blank" rel="noopener noreferrer" className="group mt-5 inline-flex max-w-full items-start gap-1 text-[15.5px] font-medium text-ink/80 hover:text-ink">
              <span className="min-w-0 [overflow-wrap:anywhere]">
                <Marker>{AUTHOR.name}</Marker>
              </span>
              <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 opacity-50 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </a>
            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              {SOCIALS.map(({ label, Icon, url, tint, tilt }) => (
                <motion.a
                  key={label}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${AUTHOR.name} on ${label}`}
                  initial={{ rotate: tilt }}
                  whileHover={{ y: -4, rotate: 0, scale: 1.08 }}
                  whileTap={{ scale: 0.92 }}
                  transition={{ type: "spring", stiffness: 420, damping: 16 }}
                  className={`grid h-10 w-10 place-items-center rounded-[14px] shadow-[0_6px_16px_-10px_rgb(var(--ink)/0.3)] ${tint}`}
                >
                  <Icon />
                </motion.a>
              ))}
            </div>
          </div>
        </div>

        {/* bottom bar */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-dashed border-ink/[.14] py-5 text-[13.5px] text-dim">
          <span className="min-w-0 [overflow-wrap:anywhere]">© {new Date().getFullYear()} PDFChat · End of document</span>
          <span className="inline-flex min-w-0 flex-wrap items-center gap-1.5">
            Made with <Heart className="h-3.5 w-3.5 shrink-0" /> by{" "}
            <a href={AUTHOR.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-ink [overflow-wrap:anywhere] hover:underline">
              {AUTHOR.name}
            </a>
          </span>
          <motion.button
            onClick={() => scrollToHash("#top")}
            whileHover={{ y: -3 }}
            whileTap={{ scale: 0.95 }}
            transition={{ type: "spring", stiffness: 420, damping: 18 }}
            className="btn !h-9 !px-3.5 !text-[13px]"
          >
            Back to top <ArrowUp className="h-3.5 w-3.5" strokeWidth={2.4} />
          </motion.button>
        </div>
      </div>
    </footer>
  );
}
