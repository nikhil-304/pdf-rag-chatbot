import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FileText, Check, ArrowDown, ArrowUpRight } from "lucide-react";
import { useInView, ease, Logo } from "./ui";
import { Spark } from "./Mascots";
import CreatorSpotlight from "./CreatorSpotlight";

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
        <motion.h3
          initial={{ opacity: 0, y: 8, filter: "blur(8px)" }}
          whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          viewport={{ once: true, margin: "0px 0px -8% 0px" }}
          transition={{ duration: 0.65, ease, delay: delay + 0.12 }}
          className="display text-[23px] leading-[1.05] tracking-[-0.04em]"
        >
          {title}
        </motion.h3>
        <motion.p
          initial={{ opacity: 0, y: 8, filter: "blur(6px)" }}
          whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          viewport={{ once: true, margin: "0px 0px -8% 0px" }}
          transition={{ duration: 0.65, ease, delay: delay + 0.2 }}
          className="mt-2 max-w-[44ch] text-[14.5px] leading-snug text-dim"
        >
          {text}
        </motion.p>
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
    cmd: 'grep -iE "summar|finding.*q3" *.pdf',
    qk: ["key findings", "Q3"],
    ak: ["18%", "2.1%"],
  },
  {
    tab: "Find a clause",
    file: "master-agreement.pdf",
    q: "What is the termination notice period?",
    a: "Either party may terminate with 60 days written notice. In the first 12 months, it's 90 days.",
    cite: "p. 12",
    cmd: 'grep -iE "terminat.*notice" *.pdf',
    qk: ["termination", "notice period"],
    ak: ["60 days", "90 days"],
  },
  {
    tab: "Explain",
    file: "attention-paper.pdf",
    q: "Why use multi-head attention?",
    a: "It lets the model attend to different representation subspaces at once, which a single head would average away.",
    cite: "p. 4",
    cmd: 'grep -i "multi.?head" *.pdf',
    qk: ["multi-head attention"],
    ak: ["different representation subspaces"],
  },
];

const esc = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/* keywords get a soft blue marker that sweeps in */
function Marked({ text, keys, lit, onBlue }) {
  const re = new RegExp(`(${keys.map(esc).join("|")})`, "g");
  return text.split(re).map((part, i) => {
    const k = keys.indexOf(part);
    if (k < 0) return <React.Fragment key={i}>{part}</React.Fragment>;
    const bg = onBlue ? "rgb(255 255 255 / .28)" : "rgb(var(--sky) / .16)";
    return (
      <span
        key={i}
        className={`rounded-[5px] px-[3px] font-semibold ${onBlue ? "text-white" : "text-sky"}`}
        style={{
          backgroundImage: `linear-gradient(${bg}, ${bg})`,
          backgroundRepeat: "no-repeat",
          backgroundSize: lit ? "100% 100%" : "0% 100%",
          transition: `background-size .5s var(--ease) ${k * 0.15}s`,
        }}
      >
        {part}
      </span>
    );
  });
}

function ChatStage() {
  const ref = useRef(null);
  const inView = useInView(ref);
  const [idx, setIdx] = useState(0);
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
          // always move on to the next scenario, even after a tab click
          later(() => setIdx((n) => (n + 1) % SCENARIOS.length), 4200);
        };
        streamA();
      }, 1200);
    };
    later(typeQ, 450);
    return () => {
      dead = true;
      timers.forEach(clearTimeout);
    };
  }, [idx, run, inView, s, words]);

  const typed = phase !== "typing";
  return (
    <div ref={ref} className="relative flex min-h-[440px] flex-col items-center justify-center overflow-hidden px-5 pb-16 pt-12">
      {/* soft light behind the conversation */}
      <div className="pointer-events-none absolute left-1/2 top-[42%] h-[300px] w-[300px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/50 blur-3xl" />

      <div className="relative flex w-full max-w-[400px] flex-col gap-5">
        {/* the document, as a floating glass pill */}
        <div className="mx-auto flex items-center gap-2 rounded-full bg-white/60 py-1.5 pl-2.5 pr-3 text-[12px] font-semibold text-ink/70 shadow-[0_8px_20px_-10px_rgba(20,60,140,.5),0_0_0_1px_rgba(255,255,255,.7)_inset] backdrop-blur-md">
          <FileText className="h-3.5 w-3.5 text-tomato" />
          <span key={s.file} style={{ animation: "pop .4s var(--spring) both" }}>{s.file}</span>
          <span className="h-1.5 w-1.5 rounded-full bg-ok" />
        </div>

        {/* you */}
        <div
          className="ml-auto max-w-[88%] rounded-[22px] rounded-br-[6px] px-4 py-3 text-[15px] font-medium leading-snug text-white [transform:rotate(.5deg)]"
          style={{ background: "linear-gradient(160deg, #4aa8ff 0%, #1f7bff 55%, #1668f0 100%)", boxShadow: "0 22px 30px -16px rgba(22,104,240,.75), 0 1px 0 rgba(255,255,255,.45) inset" }}
        >
          <span className={phase === "typing" ? "caret" : ""}>
            <Marked text={s.q.slice(0, q)} keys={s.qk} lit={typed} onBlue />
          </span>
          {q === 0 && <span className="invisible">.</span>}
        </div>

        <div className="min-h-[150px]">
          {phase === "thinking" && (
            <div className="flex items-center gap-3 pl-1" style={{ animation: "pop .4s var(--spring) both" }}>
              <span className="relative grid h-9 w-9 place-items-center">
                {[0, 1].map((i) => (
                  <span key={i} className="absolute inset-0 rounded-full border-2 border-white/80" style={{ animation: `ping 1.6s ${i * 0.5}s ease-out infinite` }} />
                ))}
                <span className="h-3 w-3 rounded-full bg-white shadow-[0_0_18px_6px_rgba(255,255,255,.9)]" />
              </span>
              <span className="text-[13px] font-semibold text-ink/55">Reading {s.file}…</span>
            </div>
          )}

          {(phase === "answering" || phase === "done") && (
            <div
              className="rounded-[22px] rounded-bl-[6px] bg-white/85 p-4 shadow-[0_28px_40px_-22px_rgba(20,60,140,.6),0_0_0_1px_rgba(255,255,255,.9)_inset] backdrop-blur-md [transform:rotate(-.5deg)]"
              style={{ animation: "pop .5s var(--spring) both" }}
            >
              <div className="flex gap-2.5">
                <span className="mt-0.5 shrink-0">
                  <Logo size={22} />
                </span>
                <p className={`min-w-0 text-[14.5px] leading-[1.65] text-ink/85 ${phase === "answering" ? "caret" : ""}`}>
                  <Marked text={words.slice(0, a).join(" ")} keys={s.ak} lit={phase === "done"} />
                </p>
              </div>
              {phase === "done" && (
                <span
                  className="mt-3 ml-[34px] inline-flex items-center gap-1 rounded-full py-1 pl-2 pr-2.5 text-[11.5px] font-semibold text-sky"
                  style={{ background: "rgb(var(--sky) / .12)", animation: "pop .5s var(--spring) both" }}
                >
                  <FileText className="h-3 w-3" />
                  {s.file} · {s.cite}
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

/* shared glass look */
const GLASS = "bg-white/60 backdrop-blur-md shadow-[0_14px_28px_-14px_rgba(20,40,90,.45),0_0_0_1px_rgba(255,255,255,.75)_inset]";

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
  const [spot, setSpot] = useState(null);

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
    setSpot({ x: px * 100, y: py * 100 });
    setHits(next);
  };

  const ranked = Object.entries(hits).sort((x, y) => y[1] - x[1]);
  const rank = Object.fromEntries(ranked.map(([i], r) => [i, r + 1]));
  const top = ranked.length ? ranked[0][1] : 0;

  return (
    <div className="relative flex min-h-[380px] flex-col items-center justify-center gap-5 overflow-hidden p-5">
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[280px] w-[280px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/50 blur-3xl" />
      <div className={`relative flex items-center gap-2 rounded-full py-1.5 pl-3.5 pr-1.5 text-[12px] font-semibold text-ink/65 ${GLASS}`}>
        closest passage
        <span className="tnum rounded-full bg-ink px-2.5 py-0.5 text-white">{top ? top.toFixed(2) : "—"}</span>
      </div>

      <div
        ref={wrap}
        onPointerMove={onMove}
        onPointerLeave={() => {
          setProbing(false);
          setSpot(null);
        }}
        className="relative grid aspect-square w-full max-w-[290px] cursor-crosshair gap-[7px]"
        style={{ gridTemplateColumns: `repeat(${COLS}, 1fr)`, gridTemplateRows: `repeat(${ROWS}, 1fr)` }}
      >
        <motion.div
          className="pointer-events-none absolute z-0 h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{ background: "radial-gradient(circle, rgb(255 140 60 / .55), transparent 70%)" }}
          initial={false}
          animate={{ left: `${spot ? spot.x : 50}%`, top: `${spot ? spot.y : 50}%`, opacity: spot ? 1 : 0, scale: spot ? 1 : 0.5 }}
          transition={{ type: "spring", stiffness: 260, damping: 24 }}
        />
        {Array.from({ length: N }, (_, i) => {
          const sc = hits[i] || 0;
          return (
            <motion.span
              key={i}
              className="relative z-10 grid place-items-center rounded-[8px] text-[10px] font-bold text-white"
              initial={false}
              animate={{
                backgroundColor: sc ? `rgb(255 90 54 / ${0.45 + sc * 0.55})` : "rgb(255 255 255 / 0.55)",
                scale: sc ? 1.05 + sc * 0.2 : 1,
                boxShadow: sc ? "0 10px 18px -8px rgb(255 90 54 / .75), 0 0 0 1px rgb(255 255 255 / .5) inset" : "0 0 0 1px rgb(255 255 255 / .7) inset",
              }}
              transition={{ type: "spring", stiffness: 380, damping: 20 }}
            >
              {rank[i]}
            </motion.span>
          );
        })}
      </div>
      <p className="relative text-[11.5px] font-medium text-ink/45">{probing ? "ranked by similarity" : "move your cursor over the pages"}</p>
    </div>
  );
}

/* ─────────────────────────────────────────────────────
   3 · Citations — a glass tag that follows the highlighted line
   ───────────────────────────────────────────────────── */
const LINES = [74, 92, 60, 86, 68, 80, 48];
const ROW_H = 17;
const ROW_TOP = 46;

function CitationStage() {
  const stageRef = useRef(null);
  const inView = useInView(stageRef);
  const [active, setActive] = useState(3);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (touched || !inView) return;
    const t = setInterval(() => setActive((n) => (n + 2) % LINES.length), 2600);
    return () => clearInterval(t);
  }, [touched, inView]);

  return (
    <div ref={stageRef} className="relative flex min-h-[290px] items-center justify-center overflow-hidden p-6" onPointerLeave={() => setTouched(false)}>
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[260px] w-[260px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/50 blur-3xl" />
      <div className={`relative w-full max-w-[250px] rounded-[22px] p-5 ${GLASS}`}>
        <div className="mb-3 flex items-center gap-2">
          <span className="h-2.5 w-20 rounded-full bg-ink/70" />
          <span className="ml-auto h-2 w-6 rounded-full bg-ink/15" />
        </div>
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
            <span className="relative block h-[7px] rounded-full bg-ink/[.16]" style={{ width: `${w}%` }} />
          </div>
        ))}

        <motion.div
          className="absolute -right-6 z-10 flex items-center gap-1.5 rounded-full bg-ink py-1.5 pl-2.5 pr-2 text-[11.5px] font-semibold text-white shadow-[0_14px_22px_-10px_rgba(0,0,0,.6)]"
          initial={false}
          animate={{ top: ROW_TOP + active * ROW_H - 9 }}
          transition={{ type: "spring", stiffness: 300, damping: 22 }}
        >
          <span key={active} style={{ animation: "pop .4s var(--spring) both" }}>
            p. <b>{(active % 5) + 3}</b>
          </span>
          <ArrowUpRight className="h-3.5 w-3.5 text-white/70" strokeWidth={2.4} />
        </motion.div>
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
    <div className="relative flex min-h-[230px] items-center justify-center overflow-hidden p-6">
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[240px] w-[240px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/50 blur-3xl" />
      <div
        ref={box}
        className={`relative flex h-[170px] w-full max-w-[420px] touch-none select-none overflow-hidden rounded-[22px] ${GLASS}`}
        onPointerMove={(e) => {
          if (!down) return;
          const r = box.current.getBoundingClientRect();
          setPct(Math.min(75, Math.max(25, ((e.clientX - r.left) / r.width) * 100)));
        }}
        onPointerUp={() => setDown(false)}
        onPointerLeave={() => setDown(false)}
      >
        <div className="space-y-2.5 overflow-hidden p-4" style={{ width: `${pct}%` }}>
          <div className="ml-auto h-6 w-3/4 rounded-xl rounded-br-sm" style={{ background: "linear-gradient(160deg,#4aa8ff,#1668f0)", boxShadow: "0 10px 14px -8px rgba(22,104,240,.8)" }} />
          <div className="h-3 w-full rounded-full bg-ink/10" />
          <div className="h-3 w-4/5 rounded-full bg-ink/10" />
          <span className="inline-block rounded-full bg-sky/15 px-2 py-0.5 text-[10px] font-semibold text-sky">p. 4</span>
        </div>
        <div
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            setDown(true);
          }}
          className="relative z-10 w-3 shrink-0 cursor-col-resize"
        >
          <span className={`absolute inset-y-0 left-1/2 w-[2px] -translate-x-1/2 transition-colors ${down ? "bg-sky" : "bg-white/80"}`} />
          <span className={`absolute left-1/2 top-1/2 h-8 w-[14px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink shadow-lg transition-transform ${down ? "scale-110" : ""}`} />
        </div>
        <div className="flex-1 overflow-hidden bg-white/35 p-3">
          <div className="h-full rounded-lg bg-white/80 p-3 shadow-sm">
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
        <div className={`absolute left-0 top-0 h-[136px] w-[112px] rounded-[16px] ${GLASS}`}>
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
              className="absolute z-10 h-3.5 w-3.5 rounded-[4px]"
              style={{ left: 104, top: DA_HL_Y[i] - 2, background: `rgb(var(--${c}))`, boxShadow: `0 0 14px 3px rgb(var(--${c}) / .8)` }}
              initial={{ x: 0, y: 0, opacity: 0, scale: 0.6, rotate: 0 }}
              animate={{ x: [0, 40, 84], y: [0, (DA_ANS_Y[i] - DA_HL_Y[i]) * 0.4 - 14, DA_ANS_Y[i] - DA_HL_Y[i]], opacity: [0, 1, 1], scale: [0.6, 1.15, 0.9], rotate: [0, -12, 0] }}
              transition={{ duration: 0.8, ease: "easeInOut", delay: i * 0.12 }}
            />
          ))}

        {/* the answer */}
        <motion.div
          className={`absolute right-0 top-0 h-[136px] w-[124px] rounded-[16px] ${GLASS}`}
          animate={{ scale: step === 3 ? 1.04 : 1 }}
          transition={{ type: "spring", stiffness: 300, damping: 16 }}
        >
          <div className="absolute left-3 top-3 flex gap-1">
            {DA_COLORS.map((c, i) => (
              <motion.span
                key={c}
                className="h-2.5 w-2.5 rounded-full"
                style={{ background: `rgb(var(--${c}))`, boxShadow: `0 0 8px rgb(var(--${c}) / .7)` }}
                animate={{ scale: step >= 3 ? 1 : 0.4, opacity: step >= 3 ? 1 : 0.35 }}
                transition={{ type: "spring", stiffness: 420, damping: 14, delay: step >= 3 ? i * 0.12 : 0 }}
              />
            ))}
          </div>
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
        <div className="absolute left-[118px] right-[130px] top-[62px] flex items-center justify-center gap-1">
          {[0, 1, 2].map((i) => (
            <motion.span
              key={i}
              className="h-1.5 w-1.5 rounded-full bg-white"
              animate={{ opacity: step === 2 ? [0.3, 1, 0.3] : 0.55, scale: step === 2 ? [1, 1.4, 1] : 1 }}
              transition={{ duration: 0.6, delay: i * 0.12, repeat: step === 2 ? Infinity : 0 }}
            />
          ))}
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
          className={`relative h-[142px] w-[212px] overflow-hidden rounded-[20px] p-3.5 ${GLASS}`}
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

        {/* confetti when it lands */}
        {step === 4 &&
          Array.from({ length: 10 }, (_, i) => {
            const ang = (i / 10) * Math.PI * 2;
            return (
              <motion.span
                key={i}
                className="pointer-events-none absolute left-1/2 top-1/2 z-30 h-2 w-2 rounded-full"
                style={{ background: ["#ff5a36", "#ffc83d", "#1f8fff", "#12a06a", "#ff6fae"][i % 5] }}
                initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
                animate={{ x: Math.cos(ang) * 96, y: Math.sin(ang) * 72, opacity: 0, scale: 0.4 }}
                transition={{ duration: 0.8, ease: "easeOut" }}
              />
            );
          })}

        {/* the file being dragged */}
        <motion.div
          className="pointer-events-none absolute left-1/2 top-1/2 z-20 -ml-[39px] -mt-[23px]"
          initial={false}
          animate={pose}
          transition={step === 0 ? { duration: 0.01 } : { type: "spring", stiffness: 170, damping: 17 }}
        >
          <div className="flex h-[46px] w-[78px] items-center gap-2 rounded-xl bg-white/90 px-2.5 shadow-[0_20px_26px_-12px_rgba(60,80,0,.7),0_0_0_1px_rgba(255,255,255,.9)_inset]">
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
      <motion.div
        initial={{ opacity: 0, y: 16, filter: "blur(10px)" }}
        whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
        viewport={{ once: true }}
        transition={{ duration: 0.85, ease }}
        className="mb-12 max-w-[640px]"
      >
        <h2 className="h-section text-[clamp(34px,5vw,56px)]">
          Three steps. <span className="text-dim">No account, no setup.</span>
        </h2>
      </motion.div>
      <div className="grid gap-4 md:grid-cols-3">
        {STEPS.map((s, i) => (
          <Tile key={s.n} tone={s.tone} title={`${s.n}. ${s.t}`} text={s.d} delay={i * 0.09} className="!mb-0">
            {s.v}
          </Tile>
        ))}
      </div>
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
        <motion.div
          initial={{ opacity: 0, y: 16, filter: "blur(10px)" }}
          whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          viewport={{ once: true }}
          transition={{ duration: 0.85, ease }}
          className="mb-12 max-w-[720px]"
        >
          <h2 className="h-section text-[clamp(34px,5vw,58px)]">
            Not another chatbot. <span className="text-dim">A reader that shows its work.</span>
          </h2>
        </motion.div>

        <div className="flex items-stretch gap-4">
          {cols.map((col, ci) => (
            <div key={ci} className="flex min-w-0 flex-1 flex-col gap-4">
              {col.map((k, i) => (
                <React.Fragment key={k}>{TILES[k]((i + ci) * 0.07)}</React.Fragment>
              ))}
            </div>
          ))}
        </div>
      </section>

      <HowItWorks />
      <CreatorSpotlight onPick={onPick} />
    </>
  );
}
