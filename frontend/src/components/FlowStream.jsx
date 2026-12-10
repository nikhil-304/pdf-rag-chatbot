import React, { useEffect, useMemo, useRef } from "react";
import { motion } from "framer-motion";
import { ease, useInView } from "./ui";

/**
 * Two swarms around the upload tray.
 *
 *   left  — a crowd of red PDF icons that flares wide toward the TOP and
 *           narrows to the height of the tray as they're drawn into it
 *   right — the mirror image: chat bubbles thrown out of the tray, flaring
 *           wide toward the top again as they leave
 *
 * Placement is random-looking but collision-free: every item is positioned by
 * simulating the whole loop and rejecting any spot where its box would ever
 * touch another item's box. All items travel at the same speed, so the
 * spacing found at load time holds forever.
 *
 * Smoothness: each route is sampled into transform/opacity keyframes and
 * played with the Web Animations API, which runs on the compositor.
 *
 * One lone "typing…" bubble comes out of the tray now and then, never more
 * than one at a time.
 */
const W = 2200; // stage width, centred on the screen
const X0 = W / 2; // x of the tray's centre
const UP = 400; // how far the swarm reaches ABOVE the tray's centre
const DOWN = 225; // …and below it
const CY = UP + 15; // y of the tray's centre inside the stage
const H = UP + DOWN + 30; // stage height
const TRAY_HALF = 118; // half the tray's height (≈236px)
const TRAY_X0 = X0 - 280; // the tray's footprint inside the stage (≈560px wide)
const TRAY_X1 = X0 + 280;
const TRAY_Y0 = CY - TRAY_HALF;
const TRAY_Y1 = CY + TRAY_HALF;

const DUR = 42; // seconds per pass: slow and calm
const RARE = DUR * 3; // the typing bubble makes one trip per 126s
const SAMPLES = 56; // keyframes per route
const FIRST_TYPING_AT = 9; // seconds after load

const frac = (n) => n - Math.floor(n);
const laneY = (v) => CY - UP + v * (UP + DOWN);

/* seeded randomness: the same swarm on every load */
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* cubic bezier helpers */
const bez = (p, t) => {
  const u = 1 - t;
  return u * u * u * p[0] + 3 * u * u * t * p[1] + 3 * u * t * t * p[2] + t * t * t * p[3];
};
const dbez = (p, t) => {
  const u = 1 - t;
  return 3 * u * u * (p[1] - p[0]) + 6 * u * t * (p[2] - p[1]) + 3 * t * t * (p[3] - p[2]);
};

const leftRoute = (y) => ({ x: [100, 400, 760, X0], y: [y, y, CY + (y - CY) * 0.22, CY] });
const rightRoute = (y) => ({ x: [X0, W - 760, W - 400, W - 100], y: [CY, CY + (y - CY) * 0.22, y, y] });

/* how an item fades and scales along its journey */
const lookIn = (t) => ({
  opacity: t < 0.06 ? t / 0.06 : 1,
  scale: t < 0.06 ? 0.9 + 0.1 * (t / 0.06) : 1 - 0.5 * ((t - 0.06) / 0.94),
});
const lookOut = (t) => ({
  opacity: t < 0.18 ? t / 0.18 : t < 0.8 ? 1 : 1 - (t - 0.8) / 0.2,
  scale: t < 0.18 ? 0.4 + 0.6 * (t / 0.18) : 1 - 0.08 * ((t - 0.18) / 0.82),
});

/** One keyframe for position t∈[0,1] along a route. */
function frame(route, t, size, look, offset) {
  const x = bez(route.x, t);
  const y = bez(route.y, t);
  const angle = Math.atan2(dbez(route.y, t), dbez(route.x, t));
  const { opacity, scale } = look(t);
  return {
    offset,
    opacity,
    transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%) rotate(${angle.toFixed(4)}rad) scale(${(scale * size).toFixed(3)})`,
  };
}

/* ───────────── collision-free layout ───────────── */
const T_STEPS = 80; // moments of the loop we test
const GAP = 1.12; // boxes must stay at least this many "half-sizes" apart
const PDF_BOX = { w: 64, h: 80 };
const bubbleBox = (text) => (text ? { w: text.length * 7 + 30, h: 36 } : { w: 56, h: 34 });

/** Where an item's box is when it's a fraction p of the way along its route. */
function stateAt(item, p) {
  const { route, kind, size, box } = item;
  const x = bez(route.x, p);
  const y = bez(route.y, p);
  const ang = Math.atan2(dbez(route.y, p), dbez(route.x, p));
  const { opacity, scale } = kind === "in" ? lookIn(p) : lookOut(p);
  const w0 = box.w * size * scale;
  const h0 = box.h * size * scale;
  const c = Math.abs(Math.cos(ang));
  const s = Math.abs(Math.sin(ang));
  const w = w0 * c + h0 * s; // bounding box once rotated along the path
  const h = w0 * s + h0 * c;
  const behindTray = x - w / 2 > TRAY_X0 && x + w / 2 < TRAY_X1 && y - h / 2 > TRAY_Y0 && y + h / 2 < TRAY_Y1;
  return { x, y, w, h, ignore: opacity < 0.2 || behindTray };
}

/** Separation of two boxes in units of their half-sizes: below 1 means they overlap. */
const separation = (a, b) => {
  if (a.ignore || b.ignore) return Infinity;
  return Math.max(Math.abs(a.x - b.x) / ((a.w + b.w) / 2), Math.abs(a.y - b.y) / ((a.h + b.h) / 2));
};

const timeline = (it) => Array.from({ length: T_STEPS }, (_, k) => stateAt(it, frac(k / T_STEPS + it.u)));

/**
 * Place `items` one by one. Each tries random (phase u, lane v) candidates and keeps the
 * first whose box never comes within GAP of any already-placed item at any moment of the
 * loop (or, failing that, the roomiest one it found).
 */
function layout(items, r, already = []) {
  let worst = Infinity;
  const placed = already.map((it) => ({ st: timeline(it) }));
  for (const it of items) {
    let best = null;
    let bestScore = -1;
    for (let attempt = 0; attempt < 600; attempt++) {
      const cand = { ...it, u: r(), v: r() };
      cand.route = (cand.kind === "in" ? leftRoute : rightRoute)(laneY(cand.v));
      let score = Infinity;
      for (let k = 0; k < T_STEPS && score >= GAP; k++) {
        const a = stateAt(cand, frac(k / T_STEPS + cand.u));
        for (const o of placed) {
          const sp = separation(a, o.st[k]);
          if (sp < score) score = sp;
        }
      }
      if (score > bestScore) {
        bestScore = score;
        best = cand;
      }
      if (score >= GAP) break;
    }
    worst = Math.min(worst, bestScore);
    Object.assign(it, best);
    placed.push({ st: timeline(it) });
  }
  return worst; // ≥ GAP means every item found a spot clear of all the others
}

const QUESTIONS = [
  "What's the notice period?",
  "Summarize chapter 3",
  "What's the total on page 2?",
  "Who signed this?",
  "List the key dates",
  "Any penalty clauses?",
  "What changed in Q3?",
  "Where is the deadline?",
  "Explain section 4",
  "How much is due?",
  "Is there a refund policy?",
  "Key risks?",
];

const N_IN = 26;
const N_OUT = 18;

/** iOS-style "typing…" bubble: grey, tail on the left, three pulsing dots. */
function TypingBubble() {
  return (
    <div className="flex h-[34px] items-center gap-[5px] rounded-[18px] rounded-bl-md bg-[#e9e9eb] px-4 shadow-[0_12px_18px_-12px_rgba(20,17,15,.5)]">
      {[0, 1, 2].map((d) => (
        <span key={d} className="typing-dot h-[8px] w-[8px] rounded-full bg-[#8e8e93]" style={{ animationDelay: `${d * 0.18}s` }} />
      ))}
    </div>
  );
}

/** Acrobat-style file icon: red page, folded corner, white "PDF". */
export function RedPdf({ className = "h-[84px] w-[68px]" }) {
  return (
    <svg viewBox="0 0 60 74" className={`${className} drop-shadow-[0_8px_8px_rgba(120,20,15,.25)]`}>
      <defs>
        <linearGradient id="rp-g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f2473f" />
          <stop offset="1" stopColor="#d12620" />
        </linearGradient>
      </defs>
      <path d="M9 2h31l18 18v45a7 7 0 0 1-7 7H9a7 7 0 0 1-7-7V9a7 7 0 0 1 7-7z" fill="url(#rp-g)" />
      <path d="M40 2v11a7 7 0 0 0 7 7h11z" fill="#fff" fillOpacity=".42" />
      <text x="30" y="53" textAnchor="middle" fontFamily="Inter, sans-serif" fontWeight="800" fontSize="19" letterSpacing="-0.5" fill="#fff">
        PDF
      </text>
    </svg>
  );
}

export default function FlowStream() {
  const refs = useRef([]);
  const stage = useRef(null);
  const anims = useRef([]);
  const visible = useInView(stage, "200px");

  const items = useMemo(() => {
    const build = (seed) => {
      const r = rng(seed);

      // The typing bubble is a normal member of the right-hand swarm that only shows once per
      // RARE seconds. Its slot is fixed (it appears at FIRST_TYPING_AT), so it goes first and
      // everyone else is placed around its route.
      const typing = { key: "typing", kind: "rare", size: 1, box: bubbleBox(null), u: frac(-FIRST_TYPING_AT / DUR), v: 0.3 };
      typing.route = rightRoute(laneY(typing.v));
      const typingAsBubble = { ...typing, kind: "out" }; // collision maths treats it like a bubble

      const bubbles = Array.from({ length: N_OUT }, (_, i) => {
        const text = QUESTIONS[i % QUESTIONS.length];
        return { key: `out-${i}`, kind: "out", size: 0.94 + 0.12 * r(), box: bubbleBox(text), text };
      });
      const pdfs = Array.from({ length: N_IN }, (_, i) => ({ key: `in-${i}`, kind: "in", size: 0.74 + 0.44 * r(), box: PDF_BOX }));

      const worst = Math.min(layout(bubbles, r, [typingAsBubble]), layout(pdfs, r));
      return { worst, list: [...pdfs, ...bubbles, typing] };
    };

    return build(20240611).list;
  }, []);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const running = [];
    items.forEach((it, idx) => {
      const el = refs.current[idx];
      if (!el) return;
      let frames;
      let duration = DUR;
      let delay = -it.u * DUR;
      if (it.kind === "in") {
        frames = Array.from({ length: SAMPLES + 1 }, (_, k) => frame(it.route, k / SAMPLES, it.size, lookIn, k / SAMPLES));
      } else if (it.kind === "out") {
        frames = Array.from({ length: SAMPLES + 1 }, (_, k) => frame(it.route, k / SAMPLES, it.size, lookOut, k / SAMPLES));
      } else {
        // the same journey, squeezed into the first third of a long cycle, hidden the rest
        duration = RARE;
        delay = -(RARE - FIRST_TYPING_AT);
        const n = Math.round(SAMPLES / 2);
        frames = Array.from({ length: n + 1 }, (_, k) => frame(it.route, k / n, it.size, lookOut, k / n / 3));
        frames.push({ ...frames[frames.length - 1], offset: 1, opacity: 0 });
      }
      running.push(el.animate(frames, { duration: duration * 1000, delay: delay * 1000, iterations: Infinity, easing: "linear", fill: "both" }));
    });
    anims.current = running;
    return () => running.forEach((a) => a.cancel());
  }, [items]);

  // pause the whole swarm while the hero is off-screen so the GPU is free for the rest of the page
  useEffect(() => {
    anims.current.forEach((a) => (visible ? a.play() : a.pause()));
  }, [visible]);

  return (
    <div
      ref={stage}
      className="flow-stage pointer-events-none absolute left-1/2 z-0 hidden -translate-x-1/2 md:block"
      style={{ width: W, height: H, top: TRAY_HALF - CY }}
      aria-hidden="true"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.78, filter: "blur(10px)" }}
        animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
        transition={{ duration: 1.15, ease, delay: 1.28 }}
        className="relative h-full w-full"
      >
        {items.map((it, i) => (
          <div key={it.key} ref={(el) => (refs.current[i] = el)} className="flow-item">
            {it.kind === "in" && <RedPdf />}
            {it.kind === "out" && (
              <div className="bubble-me whitespace-nowrap rounded-[18px] rounded-br-md px-3.5 py-2 text-[13px] font-medium shadow-[0_12px_20px_-12px_rgba(10,123,255,.7)]">{it.text}</div>
            )}
            {it.kind === "rare" && <TypingBubble />}
          </div>
        ))}
      </motion.div>
    </div>
  );
}
