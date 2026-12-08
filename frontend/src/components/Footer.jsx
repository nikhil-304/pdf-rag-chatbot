import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ArrowUp, ArrowUpRight } from "lucide-react";
import { Heart } from "./Mascots";
import { GitHubLogo, LinkedInLogo, XLogo } from "./BrandIcons";
import { Logo, AUTHOR, useInView, scrollToHash } from "./ui";

const GO = [
  { label: "Upload a PDF", to: "pick" },
  { label: "Features", to: "#features" },
  { label: "How it works", to: "#how" },
];

const PROPS = [
  ["Producer", "React + Flask"],
  ["Answers by", "Google Gemini"],
  ["Retrieval", "TF‑IDF"],
  ["Max size", "10 MB"],
];

const SOCIALS = [
  { label: "LinkedIn", Icon: LinkedInLogo, url: AUTHOR.url },
  { label: "GitHub", Icon: GitHubLogo, url: AUTHOR.github },
  { label: "X", Icon: XLogo, url: AUTHOR.x },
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
        className="flex w-full items-center gap-2 rounded-full bg-white py-1.5 pl-1.5 pr-1.5 text-left shadow-[0_0_0_1px_rgb(var(--ink)/.08),0_24px_40px_-22px_rgb(var(--ink)/.4)]"
      >
        <span className="ml-2.5 shrink-0">
          <Logo size={22} />
        </span>
        <span className="min-w-0 flex-1 truncate px-1.5 text-[15px] text-ink/80">
          <span className="caret">{text}</span>
          {!text && <span className="invisible">.</span>}
        </span>
        <span className="bubble-pdf grid h-9 w-9 shrink-0 place-items-center rounded-full text-white shadow-[0_10px_18px_-8px_rgba(211,35,29,.75)]">
          <ArrowUp className="h-4 w-4" strokeWidth={2.8} />
        </span>
      </motion.button>
    </div>
  );
}

/* the 3D red PDF file: glossy body, thick extruded edge (stacked drop-shadows, sized in em), lit fold, embossed label */
function Pdf3D({ className }) {
  const d = "0.009em";
  return (
    <svg
      viewBox="0 0 60 74"
      aria-hidden="true"
      className={`block overflow-visible ${className}`}
      style={{
        filter: ["#b81d17", "#ab1913", "#9f1611", "#93130f", "#87110d", "#7b0f0b"].map((c) => `drop-shadow(${d} ${d} 0 ${c})`).join(" ") + " drop-shadow(0 0.05em 0.06em rgba(120,20,15,0.35))",
      }}
    >
      <defs>
        <linearGradient id="f3-body" x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0" stopColor="#ff6a5e" />
          <stop offset="0.5" stopColor="#ec3a32" />
          <stop offset="1" stopColor="#d3231d" />
        </linearGradient>
        <linearGradient id="f3-sheen" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.5" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="f3-fold" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.95" />
          <stop offset="1" stopColor="#ffc9c4" stopOpacity="0.95" />
        </linearGradient>
        <clipPath id="f3-clip">
          <path d="M9 2h31l18 18v45a7 7 0 0 1-7 7H9a7 7 0 0 1-7-7V9a7 7 0 0 1 7-7z" />
        </clipPath>
      </defs>
      <path d="M9 2h31l18 18v45a7 7 0 0 1-7 7H9a7 7 0 0 1-7-7V9a7 7 0 0 1 7-7z" fill="url(#f3-body)" />
      <g clipPath="url(#f3-clip)">
        <path d="M0 0h60v34C40 28 20 30 0 38z" fill="url(#f3-sheen)" />
        <rect x="0" y="58" width="60" height="16" fill="#8f100c" opacity="0.22" />
      </g>
      <path d="M40 2.6H9A6.4 6.4 0 0 0 2.6 9v56" fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="1" strokeLinecap="round" />
      <path d="M40 2v11a7 7 0 0 0 7 7h11z" fill="url(#f3-fold)" />
      <path d="M40 13a7 7 0 0 0 7 7h11" fill="none" stroke="#a81914" strokeOpacity="0.35" strokeWidth="0.8" />
      <rect x="11" y="26" width="26" height="2.6" rx="1.3" fill="#fff" fillOpacity="0.55" />
      <rect x="11" y="32" width="38" height="2.6" rx="1.3" fill="#fff" fillOpacity="0.38" />
      <text x="30" y="55.5" textAnchor="middle" fontFamily="Inter, sans-serif" fontWeight="900" fontSize="19" letterSpacing="-0.4" fill="#8f100c" fillOpacity="0.55">
        PDF
      </text>
      <text x="30" y="54.2" textAnchor="middle" fontFamily="Inter, sans-serif" fontWeight="900" fontSize="19" letterSpacing="-0.4" fill="#fff">
        PDF
      </text>
    </svg>
  );
}

/* the 3D red PDF file doing the "PDF" of the wordmark */
function BigWordmark() {
  const ref = useRef(null);
  const inView = useInView(ref, "-10% 0px");

  return (
    <div ref={ref} role="img" aria-label="PDFChat" className="flex items-end justify-center gap-[0.04em] whitespace-nowrap pb-6 pt-[0.15em] font-bold leading-[0.9] tracking-[-0.055em] text-ink text-[clamp(64px,26vw,230px)] sm:text-[clamp(64px,17vw,230px)]">
      <motion.span
        initial={{ opacity: 0, scale: 0.3, rotate: -24, y: 40 }}
        animate={inView ? { opacity: 1, scale: 1, rotate: -6, y: 0 } : { opacity: 0, scale: 0.3, rotate: -24, y: 40 }}
        transition={{ type: "spring", stiffness: 220, damping: 14 }}
        className="inline-block origin-bottom"
      >
        <span className="block [animation:float_6s_ease-in-out_infinite]">
          <Pdf3D className="h-[0.95em] w-[0.76em]" />
        </span>
      </motion.span>
      <span aria-hidden className="inline-block pb-[0.02em]">
        Ch
        {/* zero-width anchor between the "h" and the "a": the "someone is typing…" dots hang off it */}
        <span className="relative inline-block w-0">
          <motion.span
            initial={{ opacity: 0, scale: 0.2 }}
            animate={inView ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.2 }}
            transition={{ type: "spring", stiffness: 380, damping: 15, delay: 0.15 }}
            style={{ originX: 0, originY: 1 }}
            className="absolute bottom-[0.6em] left-[-0.1em] flex h-[0.23em] items-center gap-[0.045em] rounded-[0.12em] bg-[#e9e9eb] px-[0.085em] shadow-[0_0.05em_0.08em_-0.04em_rgba(20,17,15,.45)] tracking-normal"
          >
            {[0, 1, 2].map((d) => (
              <span key={d} className="typing-dot h-[0.06em] w-[0.06em] rounded-full bg-[#8e8e93]" style={{ animationDelay: `${d * 0.18}s` }} />
            ))}
          </motion.span>
        </span>
        at
      </span>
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
          <div className="min-w-0">
            <p className="text-[26px] font-semibold leading-[1.1] tracking-[-0.035em] text-ink lg:text-[clamp(22px,2.3vw,26px)]">Ask your PDF anything.</p>
            <p className="mt-2.5 max-w-[32ch] text-[15px] leading-snug text-dim">Upload a PDF, get answers with the exact page cited.</p>
            <WhoBar />
          </div>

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

          <div className="min-w-0">
            <Head>Author</Head>
            <a href={AUTHOR.url} target="_blank" rel="noopener noreferrer" className="group mt-5 inline-flex max-w-full items-start gap-1 text-[15.5px] font-medium text-ink/80 hover:text-ink">
              <span className="min-w-0 [overflow-wrap:anywhere]">
                <Marker>{AUTHOR.name}</Marker>
              </span>
              <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 opacity-50 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </a>
            <div className="mt-5 flex items-center gap-4">
              {SOCIALS.map(({ label, Icon, url }) => (
                <a
                  key={label}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${AUTHOR.name} on ${label}`}
                  className="text-ink/50 transition-[color,transform] duration-200 hover:-translate-y-0.5 hover:text-ink"
                >
                  <Icon />
                </a>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-16">
          <BigWordmark />
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 max-sm:flex-col max-sm:text-center border-t border-dashed border-ink/[.14] py-5 text-[13.5px] text-dim">
          <span className="min-w-0 [overflow-wrap:anywhere]">© {new Date().getFullYear()} PDFChat · End of document</span>
          <span className="inline-flex min-w-0 flex-wrap items-center gap-1.5 max-sm:justify-center">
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
            className="btn !h-9 !px-3.5 !text-[13px] max-sm:mx-auto"
          >
            Back to top <ArrowUp className="h-3.5 w-3.5" strokeWidth={2.4} />
          </motion.button>
        </div>
      </div>
    </footer>
  );
}
