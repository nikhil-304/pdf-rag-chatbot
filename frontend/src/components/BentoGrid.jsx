import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FileText, Check, ArrowRight, ArrowDown, Sparkles } from "lucide-react";
import { useInView, ease, Logo } from "./ui";
import { Spark } from "./Mascots";

/* ──────────────────────────────────────────────────────────
   Tile shell. Heights come from content, so the masonry staggers.
   ────────────────────────────────────────────────────────── */
function Tile({ tone = "sky", title, text, children, delay = 0, className = "" }) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 36 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -8% 0px" }}
      transition={{ duration: 0.9, ease, delay }}
      className={`group flex flex-1 flex-col rounded-[30px] bg-white p-2 shadow-[0_0_0_1px_rgb(var(--ink)/.06),0_2px_4px_-2px_rgb(var(--ink)/.06),0_30px_50px_-40px_rgb(var(--ink)/.35)] ${className}`}
    >
      <div className={`stage-${tone} relative flex flex-1 flex-col overflow-hidden rounded-[24px] [&>*]:flex-1`}>{children}</div>
      <div className="px-5 pb-5 pt-4">
        <h3 className="display text-[23px] leading-[1.05] tracking-[-0.04em]">{title}</h3>
        <p className="mt-2 max-w-[44ch] text-[14.5px] leading-snug text-dim">{text}</p>
      </div>
    </motion.article>
  );
}

const Bold = ({ children }) => <strong className="font-semibold text-ink">{children}</strong>;
const Source = ({ children }) => (
  <span className="inline-flex items-center gap-1 rounded-full py-0.5 pl-1.5 pr-2.5 text-[12px] font-semibold text-sky" style={{ background: "rgb(var(--sky) / .12)" }}>
    <FileText className="h-3 w-3" />
    {children}
  </span>
);

/* ─────────────────────────────────────────────────────
   1 · Chat — a scripted conversation you can steer
   ───────────────────────────────────────────────────── */
const SCENARIOS = [
  {
    tab: "Summarize",
    file: "q3-report.pdf",
    q: "Summarize the key findings from Q3.",
    a: "Revenue grew 18% quarter over quarter, led by the enterprise tier. Churn fell to 2.1%, the lowest in six quarters.",
    cite: "p. 7",
  },
  {
    tab: "Find a clause",
    file: "master-agreement.pdf",
    q: "What is the termination notice period?",
    a: "Either party may terminate with 60 days written notice. In the first 12 months, it's 90 days.",
    cite: "p. 12",
  },
  {
    tab: "Explain",
    file: "attention-paper.pdf",
    q: "Why use multi-head attention?",
    a: "It lets the model attend to different representation subspaces at once, which a single head would average away.",
    cite: "p. 4",
  },
];

function ChatStage() {
  const ref = useRef(null);
  const inView = useInView(ref);
  const [idx, setIdx] = useState(0);
  const [pinned, setPinned] = useState(false);
  const [run, setRun] = useState(0);
  const [q, setQ] = useState(0);
  const [a, setA] = useState(0);
  const [phase, setPhase] = useState("typing");
  const s = SCENARIOS[idx];
  const words = useMemo(() => s.a.split(" "), [s]);

  useEffect(() => {
    if (!inView) return;
    let dead = false;
    const timers = [];
    const later = (fn, ms) => timers.push(setTimeout(() => !dead && fn(), ms));
    setQ(0);
    setA(0);
    setPhase("typing");

    let i = 0;
    const typeQ = () => {
      i += 1;
      setQ(i);
      if (i < s.q.length) return later(typeQ, 18 + Math.random() * 34);
      later(() => setPhase("thinking"), 260);
      later(() => {
        setPhase("answering");
        let w = 0;
        const streamA = () => {
          w += 1;
          setA(w);
          if (w < words.length) return later(streamA, 36 + Math.random() * 40);
          setPhase("done");
          later(() => {
            if (pinned) setRun((n) => n + 1);
            else setIdx((n) => (n + 1) % SCENARIOS.length);
          }, 4200);
        };
        streamA();
      }, 1200);
    };
    later(typeQ, 450);
    return () => {
      dead = true;
      timers.forEach(clearTimeout);
    };
  }, [idx, run, inView, pinned, s, words]);

  return (
    <div ref={ref} className="flex min-h-[440px] flex-col items-center justify-center px-4 pb-16 pt-14">
      <div className="pill absolute left-[7%] top-[9%] [animation:float_6s_ease-in-out_infinite]">
        <b>5</b> passages retrieved
      </div>
      <div className="pill absolute right-[7%] top-[16%] [animation:float_7s_ease-in-out_-2s_infinite]">
        <span className="h-2 w-2 rounded-full bg-mint" /> Gemini
      </div>

      <div className="w-full max-w-[460px] overflow-hidden rounded-[22px] bg-white shadow-[0_40px_60px_-30px_rgba(20,60,140,.55),0_0_0_1px_rgba(255,255,255,.8)_inset]">
        <div className="flex items-center gap-2 border-b border-ink/[.06] px-4 py-3">
          <FileText className="h-4 w-4 text-tomato" />
          <span className="text-[13px] font-semibold">{s.file}</span>
          <span className="ml-auto rounded-full bg-mint/15 px-2 py-0.5 text-[10.5px] font-semibold text-[#0b9a6c]">indexed</span>
        </div>
        <div className="flex min-h-[210px] flex-col gap-4 p-5">
          <div className="ml-auto max-w-[85%] rounded-[18px] rounded-br-md bubble-me px-4 py-2.5 text-[14px] text-white">
            <span className={phase === "typing" ? "caret" : ""}>{s.q.slice(0, q)}</span>
            {q === 0 && <span className="invisible">.</span>}
          </div>
          {phase === "thinking" && (
            <div className="flex items-center gap-1.5 pl-1">
              {[0, 1, 2].map((i) => (
                <span key={i} className="h-2 w-2 rounded-full bg-sky" style={{ animation: `typing 1s ${i * 0.15}s infinite` }} />
              ))}
            </div>
          )}
          {(phase === "answering" || phase === "done") && (
            <div>
              <p className={`text-[14.5px] leading-snug text-ink/85 ${phase === "answering" ? "caret" : ""}`}>{words.slice(0, a).join(" ")}</p>
              {phase === "done" && (
                <span
                  className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-sky/10 px-2.5 py-1 text-[11.5px] font-semibold text-sky"
                  style={{ animation: "pop .5s var(--spring) both" }}
                >
                  <FileText className="h-3 w-3" />
                  {s.cite}
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-4 flex justify-center gap-1.5">
        {SCENARIOS.map((sc, i) => (
          <button
            key={sc.tab}
            onClick={() => {
              setPinned(true);
              setIdx(i);
              setRun((n) => n + 1);
            }}
            className={`rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold transition-all duration-300 ${
              i === idx ? "bg-ink text-white shadow-lg" : "bg-white/70 text-ink/70 hover:bg-white"
            }`}
          >
            {sc.tab}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────
   2 · Retrieval — the cursor is the query
   ───────────────────────────────────────────────────── */
const COLS = 7;
const ROWS = 7;
const N = COLS * ROWS;

function RetrievalStage() {
  const wrap = useRef(null);
  const inView = useInView(wrap);
  const [hits, setHits] = useState({});
  const [probing, setProbing] = useState(false);

  useEffect(() => {
    if (!inView || probing) return;
    const pick = () => {
      const next = {};
      const base = Math.floor(Math.random() * N);
      [0.91, 0.78, 0.64, 0.52, 0.41].forEach((sc, i) => {
        next[(base + Math.floor((Math.random() - 0.5) * 12) * (i + 1) + N * 4) % N] = sc;
      });
      setHits(next);
    };
    pick();
    const t = setInterval(pick, 2400);
    return () => clearInterval(t);
  }, [inView, probing]);

  const onMove = (e) => {
    const r = wrap.current.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    const scored = [];
    for (let i = 0; i < N; i++) {
      const cx = ((i % COLS) + 0.5) / COLS;
      const cy = (Math.floor(i / COLS) + 0.5) / ROWS;
      scored.push([i, Math.max(0.1, 1 - Math.hypot(cx - px, cy - py) * 2.2)]);
    }
    scored.sort((x, y) => y[1] - x[1]);
    const next = {};
    scored.slice(0, 5).forEach(([i, sc]) => (next[i] = sc));
    setProbing(true);
    setHits(next);
  };

  const top = Math.max(0, ...Object.values(hits));

  return (
    <div className="flex flex-col justify-center p-5">
      <div className="pill mb-4">
        top‑5 <b className="tnum">{top ? top.toFixed(2) : "—"}</b>
      </div>
      <div
        ref={wrap}
        onPointerMove={onMove}
        onPointerLeave={() => setProbing(false)}
        className="mx-auto grid aspect-square w-full max-w-[300px] cursor-crosshair gap-[7px]"
        style={{ gridTemplateColumns: `repeat(${COLS}, 1fr)`, gridTemplateRows: `repeat(${ROWS}, 1fr)` }}
      >
        {Array.from({ length: N }, (_, i) => {
          const sc = hits[i] || 0;
          return (
            <motion.span
              key={i}
              className="rounded-[7px]"
              initial={false}
              animate={{
                backgroundColor: sc ? `rgb(255 90 54 / ${0.35 + sc * 0.65})` : "rgb(255 255 255 / 0.8)",
                scale: sc ? 1.05 + sc * 0.2 : 1,
                rotate: sc ? ((i % 3) - 1) * 4 * sc : 0,
                boxShadow: sc ? "0 10px 14px -8px rgb(255 90 54 / .6)" : "0 2px 0 rgb(255 255 255 / .5) inset",
              }}
              transition={{ type: "spring", stiffness: 380, damping: 20 }}
            />
          );
        })}
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────
   3 · Citations — a highlighter that follows your cursor
   ───────────────────────────────────────────────────── */
const LINES = [74, 92, 60, 86, 68, 80, 48];

function CitationStage() {
  const [active, setActive] = useState(3);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (touched) return;
    const t = setInterval(() => setActive((n) => (n + 2) % LINES.length), 2600);
    return () => clearInterval(t);
  }, [touched]);

  return (
    <div className="relative flex min-h-[250px] items-center justify-center p-6" onPointerLeave={() => setTouched(false)}>
      <div className="relative w-full max-w-[250px] rounded-2xl bg-white p-5 shadow-[0_30px_40px_-24px_rgba(200,60,20,.5)] [transform:rotate(-2deg)]">
        <div className="mb-3 h-2.5 w-20 rounded-full bg-ink/80" />
        {LINES.map((w, i) => (
          <div
            key={i}
            className="relative -mx-1.5 px-1.5 py-[5px]"
            onPointerEnter={() => {
              setTouched(true);
              setActive(i);
            }}
          >
            {active === i && (
              <span
                key={`${i}${touched}`}
                className="absolute inset-y-[2px] left-0 origin-left rounded-[4px] bg-sun/70"
                style={{ width: `${w + 6}%`, animation: "sweep .5s var(--ease) both" }}
              />
            )}
            <span className="relative block h-[7px] rounded-full bg-ink/[.14]" style={{ width: `${w}%` }} />
          </div>
        ))}
        <span key={active} className="pill absolute -right-5 top-6" style={{ animation: "pop .5s var(--spring) both" }}>
          p. <b>{(active % 5) + 3}</b>
        </span>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────
   7 · Split view — drag the divider
   ───────────────────────────────────────────────────── */
function SplitStage() {
  const box = useRef(null);
  const [pct, setPct] = useState(45);
  const [down, setDown] = useState(false);

  return (
    <div className="flex min-h-[230px] items-center justify-center p-6">
      <div
        ref={box}
        className="relative flex h-[170px] w-full max-w-[420px] touch-none select-none overflow-hidden rounded-[20px] bg-white shadow-[0_30px_40px_-24px_rgba(20,60,140,.6)]"
        onPointerMove={(e) => {
          if (!down) return;
          const r = box.current.getBoundingClientRect();
          setPct(Math.min(75, Math.max(25, ((e.clientX - r.left) / r.width) * 100)));
        }}
        onPointerUp={() => setDown(false)}
        onPointerLeave={() => setDown(false)}
      >
        <div className="space-y-2.5 overflow-hidden p-4" style={{ width: `${pct}%` }}>
          <div className="ml-auto h-6 w-3/4 rounded-xl rounded-br-sm bg-ink" />
          <div className="h-3 w-full rounded-full bg-ink/10" />
          <div className="h-3 w-4/5 rounded-full bg-ink/10" />
          <span className="inline-block rounded-full bg-sky/10 px-2 py-0.5 text-[10px] font-semibold text-sky">p. 4</span>
        </div>
        <div
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            setDown(true);
          }}
          className="relative z-10 w-3 shrink-0 cursor-col-resize"
        >
          <span className={`absolute inset-y-0 left-1/2 w-[2px] -translate-x-1/2 transition-colors ${down ? "bg-sky" : "bg-ink/10"}`} />
          <span className={`absolute left-1/2 top-1/2 h-8 w-[14px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink shadow-lg transition-transform ${down ? "scale-110" : ""}`} />
        </div>
        <div className="flex-1 overflow-hidden bg-paper p-3">
          <div className="h-full rounded-lg bg-white p-3 shadow-sm">
            <div className="mb-2 h-2 w-1/2 rounded-full bg-ink/70" />
            {[100, 90, 96, 70, 88].map((w, i) => (
              <div key={i} className={`mb-2 h-[5px] rounded-full ${i === 2 ? "bg-sun" : "bg-ink/10"}`} style={{ width: `${w}%` }} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────
   Answers made from your pages: highlighted passages fly out of
   the document and become the answer, colour for colour.
   ───────────────────────────────────────────────────── */
const DA_COLORS = ["sun", "pink", "sky"];
const DA_HL_Y = [32, 64, 96]; // highlight bars inside the document
const DA_ANS_Y = [38, 62, 86]; // answer bars
const DA_ANS_W = [92, 74, 100];

function PipelineStage() {
  const ref = useRef(null);
  const inView = useInView(ref);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!inView) return;
    const t = setInterval(() => setStep((n) => (n + 1) % 7), 850);
    return () => clearInterval(t);
  }, [inView]);

  return (
    <div ref={ref} className="flex min-h-[176px] items-center justify-center px-3 py-6">
      <div className="relative h-[136px] w-[300px] shrink-0">
        {/* the document */}
        <div className="absolute left-0 top-0 h-[136px] w-[112px] rounded-[12px] bg-white shadow-[0_18px_24px_-14px_rgba(10,100,70,.6)]">
          <div className="absolute left-2.5 top-3.5 h-[6px] w-10 rounded-full bg-ink/75" />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="absolute left-2.5 h-[6px] rounded-full bg-ink/12" style={{ top: 34 + i * 16, width: i % 2 ? 76 : 88 }} />
          ))}
          {DA_COLORS.map((c, i) => (
            <motion.div
              key={c}
              className="absolute left-1.5 h-[10px] origin-left rounded-[3px]"
              style={{ top: DA_HL_Y[i], width: 98, background: `rgb(var(--${c}) / .75)` }}
              animate={{ scaleX: step >= 1 ? 1 : 0 }}
              transition={{ duration: 0.45, ease, delay: step >= 1 ? i * 0.14 : 0 }}
            />
          ))}
          {/* ink lines drawn over the highlights so they read as marked text */}
          {DA_COLORS.map((c, i) => (
            <div key={c} className="absolute left-2.5 h-[6px] rounded-full bg-ink/45" style={{ top: DA_HL_Y[i] + 2, width: 70 + (i % 2) * 14 }} />
          ))}
        </div>

        {/* the passages in flight */}
        {step === 2 &&
          DA_COLORS.map((c, i) => (
            <motion.span
              key={c}
              className="absolute z-10 h-3.5 w-3.5 rounded-[4px] shadow-md"
              style={{ left: 104, top: DA_HL_Y[i] - 2, background: `rgb(var(--${c}))` }}
              initial={{ x: 0, y: 0, opacity: 0, scale: 0.6, rotate: 0 }}
              animate={{ x: [0, 40, 84], y: [0, (DA_ANS_Y[i] - DA_HL_Y[i]) * 0.4 - 14, DA_ANS_Y[i] - DA_HL_Y[i]], opacity: [0, 1, 1], scale: [0.6, 1.15, 0.9], rotate: [0, -12, 0] }}
              transition={{ duration: 0.8, ease: "easeInOut", delay: i * 0.12 }}
            />
          ))}

        {/* the answer */}
        <motion.div
          className="absolute right-0 top-0 h-[136px] w-[124px] rounded-[14px] bg-white shadow-[0_18px_24px_-14px_rgba(10,100,70,.6)]"
          animate={{ scale: step === 3 ? 1.04 : 1 }}
          transition={{ type: "spring", stiffness: 300, damping: 16 }}
        >
          <Sparkles className="absolute left-3 top-3 h-3.5 w-3.5 text-ink/40" strokeWidth={2.2} />
          {DA_COLORS.map((c, i) => (
            <motion.div
              key={c}
              className="absolute left-3 h-[10px] origin-left rounded-[3px]"
              style={{ top: DA_ANS_Y[i], width: DA_ANS_W[i] - 20, background: `rgb(var(--${c}) / .75)` }}
              animate={{ scaleX: step >= 3 ? 1 : 0 }}
              transition={{ duration: 0.4, ease, delay: step >= 3 ? i * 0.12 : 0 }}
            />
          ))}
          <motion.span
            className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full py-0.5 pl-1.5 pr-2 text-[10.5px] font-semibold text-sky"
            style={{ background: "rgb(var(--sky) / .12)" }}
            animate={{ scale: step >= 4 ? 1 : 0, opacity: step >= 4 ? 1 : 0 }}
            transition={{ type: "spring", stiffness: 480, damping: 16 }}
          >
            <FileText className="h-3 w-3" />
            p. 7
          </motion.span>
        </motion.div>

        {/* a soft arrow between them */}
        <div className="absolute left-[118px] right-[130px] top-[66px] flex justify-center">
          <ArrowRight className="h-4 w-4 text-ink/30" strokeWidth={2.4} />
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────
   8 · Drop it anywhere: a file is dragged over the page, the page
   reacts, the file lands, and it's off
   ───────────────────────────────────────────────────── */
const DROP_POSE = [
  { x: 170, y: -100, opacity: 0, rotate: 18, scale: 1 }, // 0 off-screen
  { x: 78, y: -44, opacity: 1, rotate: 9, scale: 1 }, // 1 dragging in
  { x: 6, y: -6, opacity: 1, rotate: -3, scale: 1.06 }, // 2 hovering over the page
  { x: 0, y: 8, opacity: 0, rotate: 0, scale: 0.2 }, // 3 dropped
];

function DropStage() {
  const ref = useRef(null);
  const inView = useInView(ref);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!inView) return;
    const t = setInterval(() => setStep((n) => (n + 1) % 7), 950);
    return () => clearInterval(t);
  }, [inView]);

  const over = step === 2;
  const landed = step >= 3;
  const pose = DROP_POSE[Math.min(step, 3)];

  return (
    <div ref={ref} className="relative grid min-h-[236px] place-items-center overflow-hidden">
      <div className="relative">
        {/* the "drop anywhere" frame */}
        <motion.div
          className="pointer-events-none absolute -inset-5 rounded-[26px] border-[2.5px] border-dashed"
          initial={false}
          animate={{ opacity: over || step === 3 ? 1 : 0, scale: over ? 1 : step === 3 ? 1.03 : 1.12, borderColor: step === 3 ? "#12a06a" : "#1f8fff" }}
          transition={{ duration: 0.45, ease }}
        />
        <motion.div
          className="pointer-events-none absolute -top-[70px] left-1/2 grid h-10 w-10 -translate-x-1/2 place-items-center rounded-full bg-white text-sky shadow-[0_12px_18px_-10px_rgba(60,80,0,.7)]"
          initial={false}
          animate={{ opacity: over ? 1 : 0, y: over ? [0, -6, 0] : 10, scale: over ? 1 : 0.6 }}
          transition={over ? { y: { duration: 0.9, repeat: Infinity }, opacity: { duration: 0.3 } } : { duration: 0.3 }}
        >
          <ArrowDown className="h-5 w-5" strokeWidth={2.6} />
        </motion.div>

        {/* a stand-in for the page */}
        <motion.div
          className="relative h-[142px] w-[212px] overflow-hidden rounded-[16px] bg-white p-3.5 shadow-[0_24px_30px_-16px_rgba(60,80,0,.6)]"
          animate={{ scale: over ? 0.94 : 1, filter: over ? "blur(1.5px)" : "blur(0px)", opacity: over ? 0.85 : 1 }}
          transition={{ type: "spring", stiffness: 240, damping: 22 }}
        >
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-ink/15" />
            <span className="h-2 w-2 rounded-full bg-ink/15" />
            <span className="h-2 w-2 rounded-full bg-ink/15" />
            <span className="ml-2 h-[7px] w-20 rounded-full bg-ink/10" />
          </div>
          <div className="mt-4 h-4 w-28 rounded-md bg-ink/80" />
          <div className="mt-3 space-y-2">
            <div className="h-[6px] w-full rounded-full bg-ink/10" />
            <div className="h-[6px] w-5/6 rounded-full bg-ink/10" />
            <div className="h-[6px] w-2/3 rounded-full bg-ink/10" />
          </div>
          <div className="mt-4 h-7 w-24 rounded-full bg-ink/10" />

          {/* after the drop: it's already working */}
          <motion.div
            className="absolute inset-0 grid place-items-center bg-white/90"
            initial={false}
            animate={{ opacity: step >= 4 ? 1 : 0 }}
            transition={{ duration: 0.3 }}
          >
            <div className="flex flex-col items-center gap-2.5">
              <motion.span
                initial={false}
                animate={{ scale: step >= 4 ? 1 : 0 }}
                transition={{ type: "spring", stiffness: 420, damping: 15 }}
                className="grid h-11 w-11 place-items-center rounded-full bg-ok text-white shadow-[0_12px_16px_-8px_rgba(10,100,70,.7)]"
              >
                <Check className="h-6 w-6" strokeWidth={3} />
              </motion.span>
              <div className="h-1.5 w-24 overflow-hidden rounded-full bg-ink/10">
                <motion.div className="h-full rounded-full bg-ok" initial={false} animate={{ width: step >= 4 ? "100%" : "0%" }} transition={{ duration: 1.2, ease }} />
              </div>
            </div>
          </motion.div>
        </motion.div>

        {/* the file being dragged */}
        <motion.div
          className="pointer-events-none absolute left-1/2 top-1/2 z-20 -ml-[39px] -mt-[23px]"
          initial={false}
          animate={pose}
          transition={step === 0 ? { duration: 0.01 } : { type: "spring", stiffness: 170, damping: 17 }}
        >
          <div className="flex h-[46px] w-[78px] items-center gap-2 rounded-xl bg-white px-2.5 shadow-[0_20px_26px_-12px_rgba(60,80,0,.7)]">
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-tomato text-white">
              <FileText className="h-4 w-4" strokeWidth={2.2} />
            </span>
            <span className="flex-1 space-y-1.5">
              <span className="block h-[4px] rounded-full bg-ink/20" />
              <span className="block h-[4px] w-2/3 rounded-full bg-ink/20" />
            </span>
          </div>
          {/* the pointer holding it */}
          <motion.svg
            width="18"
            height="20"
            viewBox="0 0 18 20"
            className="absolute -bottom-3 right-0 drop-shadow-md"
            animate={{ opacity: step === 1 || over ? 1 : 0 }}
          >
            <path d="M2 1.5l13 8.2-5.6 1.3 3.3 6.3-2.6 1.3-3.2-6.4L2 16.2z" fill="rgb(20 17 15)" stroke="#fff" strokeWidth="1.5" strokeLinejoin="round" />
          </motion.svg>
        </motion.div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────
   How it works — three pastel steps
   ───────────────────────────────────────────────────── */
const STEPS = [
  {
    n: "1",
    t: "Drop a PDF",
    tone: "sky",
    d: "Up to 10 MB. Text is extracted page by page.",
    v: (
      <div className="flex h-[190px] items-center justify-center p-6">
        <div className="flex w-full max-w-[270px] items-center gap-3 rounded-2xl bg-white p-3.5 shadow-[0_24px_30px_-18px_rgba(20,60,140,.6)]">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-tomato/10 text-tomato">
            <FileText className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13.5px] font-semibold">Q3 Financial Review.pdf</p>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-ink/[.07]">
              <motion.div className="h-full rounded-full bg-sky" initial={{ width: 0 }} whileInView={{ width: "100%" }} viewport={{ once: true }} transition={{ duration: 1.6, ease, delay: 0.3 }} />
            </div>
          </div>
        </div>
      </div>
    ),
  },
  {
    n: "2",
    t: "It gets indexed",
    tone: "sun",
    d: "Overlapping passages, vectorised with TF‑IDF.",
    v: (
      <div className="grid h-[190px] place-items-center p-6">
        <div className="grid grid-cols-5 gap-2">
          {Array.from({ length: 15 }, (_, i) => (
            <motion.span
              key={i}
              className="h-8 w-10 rounded-lg bg-white shadow-[0_6px_10px_-6px_rgba(120,80,0,.5)]"
              initial={{ opacity: 0, scale: 0.5 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ type: "spring", stiffness: 300, damping: 18, delay: 0.1 + i * 0.05 }}
            />
          ))}
        </div>
      </div>
    ),
  },
  {
    n: "3",
    t: "Ask away",
    tone: "mint",
    d: "The closest passages go to Gemini, and the answer comes back with pages.",
    v: (
      <div className="relative grid h-[190px] place-items-center p-6">
        <div className="w-[230px] rounded-[20px] rounded-bl-md bg-white p-4 shadow-[0_24px_30px_-16px_rgba(10,120,90,.6)]">
          <p className="text-[13.5px] leading-snug text-ink/80">
            Revenue grew <Bold>18%</Bold> quarter over quarter.
          </p>
          <div className="mt-2.5">
            <Source>p. 7</Source>
          </div>
        </div>
        <Spark color="sun" className="absolute right-[16%] top-[14%] h-7 w-7" />
      </div>
    ),
  },
];

function HowItWorks() {
  return (
    <section id="how" className="mx-auto max-w-[1200px] px-5 pt-32 sm:px-8">
      <motion.div initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.9, ease }} className="mb-12 max-w-[640px]">
        <h2 className="h-section text-[clamp(34px,5vw,56px)]">
          Three steps. <span className="text-dim">No account, no setup.</span>
        </h2>
      </motion.div>
      <div className="grid gap-4 md:grid-cols-3">
        {STEPS.map((s, i) => (
          <Tile key={s.n} tone={s.tone} title={`${s.n}. ${s.t}`} text={s.d} delay={i * 0.08} className="!mb-0">
            {s.v}
          </Tile>
        ))}
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────
   Closing call to action
   ───────────────────────────────────────────────────── */
function Closing({ onPick }) {
  return (
    <section className="mx-auto max-w-[1200px] px-5 pt-32 sm:px-8">
      <motion.div
        initial={{ opacity: 0, y: 32, scale: 0.98 }}
        whileInView={{ opacity: 1, y: 0, scale: 1 }}
        viewport={{ once: true, margin: "0px 0px -10% 0px" }}
        transition={{ duration: 1, ease }}
        className="stage-sun relative overflow-hidden rounded-[40px] px-6 py-24 text-center"
      >
        <div className="pointer-events-none absolute inset-0 opacity-50" style={{ backgroundImage: "radial-gradient(rgb(255 255 255 / .9) 1.2px, transparent 1.5px)", backgroundSize: "20px 20px" }} />
        <div className="relative">
          <motion.div
            className="mx-auto mb-8 w-fit drop-shadow-[0_24px_20px_rgba(160,30,25,.3)]"
            initial={{ scale: 0.4, rotate: -20, opacity: 0 }}
            whileInView={{ scale: 1, rotate: -6, opacity: 1 }}
            viewport={{ once: true }}
            transition={{ type: "spring", stiffness: 160, damping: 13, delay: 0.2 }}
          >
            <motion.div animate={{ y: [0, -8, 0] }} transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}>
              <Logo size={96} />
            </motion.div>
          </motion.div>
          <h2 className="h-section mx-auto max-w-[560px] text-[clamp(34px,5vw,58px)]">Got a PDF you've been avoiding?</h2>
          <p className="mx-auto mt-4 max-w-[400px] text-[17px] text-ink/60">Drop it in. It's indexed in seconds.</p>
          <motion.button onClick={onPick} whileHover={{ y: -3, rotate: -1 }} whileTap={{ scale: 0.96 }} className="btn btn-ink btn-lg mt-9">
            Upload a PDF
            <ArrowRight className="h-4 w-4" strokeWidth={2.4} />
          </motion.button>
        </div>
      </motion.div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────
   Section: masonry
   ───────────────────────────────────────────────────── */
/* ─────────────────────────────────────────────────────
   Arrangement. Each plan is built so its columns end at the same
   height.
   ───────────────────────────────────────────────────── */
const TILES = {
  ask: (d) => (
    <Tile tone="sky" title="Ask in plain English" text="Type a question the way you'd ask a colleague. Answers stream in with the page they came from." delay={d}>
      <ChatStage />
    </Tile>
  ),
  retrieval: (d) => (
    <Tile tone="sun" title="Finds the right passage" text="Pages become chunks, ranked by similarity. Move your cursor to play query." delay={d}>
      <RetrievalStage />
    </Tile>
  ),
  cite: (d) => (
    <Tile tone="blush" title="Every claim has a page" text="Click a source and the viewer jumps straight to it." delay={d}>
      <CitationStage />
    </Tile>
  ),
  split: (d) => (
    <Tile tone="sky" title="Read and ask, side by side" text="Drag the divider to give the document or the conversation more room." delay={d}>
      <SplitStage />
    </Tile>
  ),
  pipeline: (d) => (
    <Tile tone="mint" title="Answers from your pages" text="The passages that match your question are lifted out of the document and stitched into the answer." delay={d}>
      <PipelineStage />
    </Tile>
  ),
  drop: (d) => (
    <Tile tone="lime" title="Drop it anywhere" text="Drag a PDF onto any part of the page and it starts right away. No hunting for a button." delay={d}>
      <DropStage />
    </Tile>
  ),
};

const PLANS = {
  3: [
    ["ask", "pipeline"],
    ["cite", "drop"],
    ["retrieval", "split"],
  ],
  2: [
    ["ask", "pipeline", "cite"],
    ["retrieval", "drop", "split"],
  ],
  1: [["ask", "pipeline", "retrieval", "cite", "drop", "split"]],
};

function useColumns() {
  const get = () => (typeof window === "undefined" ? 3 : window.matchMedia("(min-width: 1024px)").matches ? 3 : window.matchMedia("(min-width: 700px)").matches ? 2 : 1);
  const [n, setN] = useState(get);
  useEffect(() => {
    const on = () => setN(get());
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  return n;
}

export default function BentoGrid({ onPick }) {
  const cols = PLANS[useColumns()];
  return (
    <>
      <section id="features" className="mx-auto max-w-[1200px] px-5 pt-28 sm:px-8">
        <motion.div initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.9, ease }} className="mb-12 max-w-[720px]">
          <h2 className="h-section text-[clamp(34px,5vw,58px)]">
            Not another chatbot. <span className="text-dim">A reader that shows its work.</span>
          </h2>
        </motion.div>

        <div className="flex items-stretch gap-4">
          {cols.map((col, ci) => (
            <div key={ci} className="flex min-w-0 flex-1 flex-col gap-4">
              {col.map((k, i) => (
                <React.Fragment key={k}>{TILES[k]((i + ci) * 0.06)}</React.Fragment>
              ))}
            </div>
          ))}
        </div>
      </section>

      <HowItWorks />
      <Closing onPick={onPick} />
    </>
  );
}
