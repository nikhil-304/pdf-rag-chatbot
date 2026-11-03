import React, { useEffect, useRef, useState } from "react";
import { motion, useMotionValue } from "framer-motion";
import { ArrowUp, Linkedin } from "lucide-react";
import { Spark, Heart } from "./Mascots";
import { Wordmark, Logo, AUTHOR, useInView, scrollState, scrollToHash } from "./ui";

/* Lane colours, the same palette as the stickers. */
const BANDS = [
  [31, 143, 255],
  [18, 196, 139],
  [255, 197, 49],
  [255, 90, 54],
  [255, 122, 184],
  [150, 130, 255],
];

// one fill style per lane colour, plus the faint grey background dots (last)
const FILLS = [...BANDS.map((c) => `rgb(${c[0]} ${c[1]} ${c[2]})`), "rgb(20 17 15 / 0.22)"];

const hash = (x, y) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const smooth = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * Halftone stream. A ribbon of colour lanes drawn as dots, where dot size
 * encodes intensity.
 *  - lanes drift across the ribbon and a brightness wave runs along it
 *  - the ribbon bends toward the cursor
 *  - clicking sends a shockwave through the dots
 *  - the app icon rides the ribbon, chasing the cursor and tilting with its slope
 */
function Stream() {
  const box = useRef(null);
  const cv = useRef(null);
  const inView = useInView(box);
  const live = useRef(false);
  live.current = inView;

  const mouse = useRef({ x: -999, y: -999, tx: -999, ty: -999, inside: false });
  const ripples = useRef([]);
  const [mood, setMood] = useState("idle");

  // the icon rides on motion values (no React re-render per frame)
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const rot = useMotionValue(0);
  const [paigeW, setPaigeW] = useState(160);

  useEffect(() => {
    const el = cv.current;
    const wrap = box.current;
    const ctx = el.getContext("2d");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let W = 0, H = 0, GAP = 9, raf = 0, last = 0;
    let rider = { x: 0 };
    let moodNow = "idle";

    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      W = wrap.clientWidth;
      H = wrap.clientHeight;
      GAP = W < 700 ? 7 : 9;
      el.width = W * dpr;
      el.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      setPaigeW(Math.min(190, Math.max(116, W * 0.12)));
      if (!rider.x) rider.x = W * 0.5;
    };

    // centre-line of the ribbon at x (also used to seat the icon on it)
    const centre = (x, time) => {
      const u = x / W;
      let c =
        H * 0.56 -
        u * H * 0.26 +
        Math.sin(u * 5 + time * 0.9) * H * 0.045 +
        Math.sin(u * 2.2 - time * 0.5) * H * 0.075;
      const m = mouse.current;
      if (m.inside) {
        const pull = Math.exp(-(((x - m.x) / 220) ** 2));
        c += (m.y - c) * 0.38 * pull;
      }
      return c;
    };

    const frame = (t) => {
      raf = requestAnimationFrame(frame);
      if (!W || (!live.current && last)) return;
      // ~30fps normally, ~15fps while the page is scrolling so the scroll itself stays at 60
      if (t - last < (scrollState.busy ? 64 : 30) && !reduce) return;
      last = t;

      const m = mouse.current;
      m.x += (m.tx - m.x) * 0.14;
      m.y += (m.ty - m.y) * 0.14;
      const time = reduce ? 0 : t * 0.001;

      const now = performance.now();
      ripples.current = ripples.current.filter((r) => now - r.t0 < 1600);

      ctx.clearRect(0, 0, W, H);
      const paths = FILLS.map(() => new Path2D());
      const cols = Math.ceil(W / GAP);
      const rows = Math.ceil(H / GAP);

      for (let gy = 0; gy < rows; gy++) {
        for (let gx = 0; gx < cols; gx++) {
          let x = gx * GAP + GAP / 2;
          let y = gy * GAP + GAP / 2;
          const u = x / W;
          const c = centre(x, time);
          const half = H * (0.17 + u * 0.34);
          const d = (y - c) / half;

          let boost = 0;
          let dx = 0;
          let dy = 0;
          for (const r of ripples.current) {
            const age = (now - r.t0) / 1000;
            const dist = Math.hypot(x - r.x, y - r.y);
            const ring = Math.exp(-(((dist - age * 520) / 46) ** 2)) * (1 - age / 1.6);
            if (ring > 0.02) {
              boost += ring;
              dx += ((x - r.x) / (dist || 1)) * ring * 9;
              dy += ((y - r.y) / (dist || 1)) * ring * 9;
            }
          }

          const md = Math.hypot(x - m.x, y - m.y);
          const near = m.inside && md < 120 ? 1 - md / 120 : 0;

          let r;
          let rgb;
          if (Math.abs(d) < 1) {
            // lanes drift across the ribbon; a bright wave streams along it
            const f = (((d + 1) / 2) * BANDS.length + time * 0.45) % BANDS.length;
            const band = Math.floor(f);
            const frac = f - band;
            rgb = BANDS[band];
            const stripe = 0.42 + 0.58 * Math.sin(frac * Math.PI);
            const edge = 1 - Math.pow(Math.abs(d), 4);
            const lead = smooth(0, 0.16, u);
            const stream = 0.78 + 0.22 * Math.sin(u * 16 - time * 2.6);
            r = (GAP / 2) * 1.12 * stripe * edge * lead * stream;
          } else {
            if (hash(gx, gy) < 0.9) continue;
            const fade = 1 - smooth(1, 2.6, Math.abs(d));
            if (fade <= 0 && !boost) continue;
            rgb = [20, 17, 15];
            r = 0.9 * (fade + 0.2);
          }

          if (near) {
            r *= 1 + near * 0.9;
            x += ((x - m.x) / (md || 1)) * near * 6;
            y += ((y - m.y) / (md || 1)) * near * 6;
          }
          if (boost) {
            r *= 1 + boost * 1.1;
            x += dx;
            y += dy;
          }
          if (r < 0.35) continue;

          // batch every dot of one colour into a single path (one fill per colour, not per dot)
          const rr = Math.min(r, GAP * 0.74);
          const p = paths[rgb[0] === 20 ? BANDS.length : BANDS.indexOf(rgb)];
          p.moveTo(x + rr, y);
          p.arc(x, y, rr, 0, 6.2832);
        }
      }
      for (let i = 0; i < paths.length; i++) {
        ctx.fillStyle = FILLS[i];
        ctx.fill(paths[i]);
      }

      // ── the icon rides the stream ──
      const pw = Math.min(190, Math.max(116, W * 0.12));
      const targetX = m.inside ? m.tx : W * (0.5 + 0.26 * Math.sin(time * 0.35));
      rider.x += (targetX - rider.x) * 0.07;
      const rx = Math.min(W - pw * 0.6, Math.max(pw * 0.6, rider.x));
      const cy = centre(rx, time);
      const slope = Math.atan2(centre(rx + 10, time) - centre(rx - 10, time), 20);
      px.set(rx - pw / 2);
      py.set(cy - pw * 0.62 * 0.9 + Math.sin(time * 3.2) * 3);
      rot.set((slope * 180) / Math.PI * 0.9);

      const want = m.inside ? "happy" : "idle";
      if (want !== moodNow) {
        moodNow = want;
        setMood(want);
      }
    };

    size();
    const ro = new ResizeObserver(size);
    ro.observe(wrap);
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [px, py, rot]);

  return (
    <div
      ref={box}
      className="absolute inset-0 touch-none"
      onPointerMove={(e) => {
        const r = box.current.getBoundingClientRect();
        const m = mouse.current;
        m.tx = e.clientX - r.left;
        m.ty = e.clientY - r.top;
        if (!m.inside) {
          m.x = m.tx;
          m.y = m.ty;
        }
        m.inside = true;
      }}
      onPointerLeave={() => {
        mouse.current.inside = false;
      }}
      onPointerDown={(e) => {
        const r = box.current.getBoundingClientRect();
        ripples.current.push({ x: e.clientX - r.left, y: e.clientY - r.top, t0: performance.now() });
      }}
    >
      <canvas ref={cv} className="h-full w-full" />
      <motion.div className="pointer-events-none absolute left-0 top-0 flex justify-center" style={{ x: px, y: py, rotate: rot, width: paigeW, transformOrigin: "50% 90%" }}>
        <div className="relative drop-shadow-[0_22px_18px_rgba(160,30,25,.35)]">
          <Logo size={Math.round(paigeW * 0.62)} />
          <Spark color="sun" className="absolute -left-6 top-0 h-7 w-7" />
          <Spark color="pink" className="absolute -right-5 -top-3 h-5 w-5" />
        </div>
      </motion.div>
    </div>
  );
}

const COLUMNS = [
  {
    title: "Product",
    links: [
      ["Upload a PDF", "#top"],
      ["Features", "#features"],
      ["How it works", "#how"],
    ],
  },
  { title: "Built with", links: [["React"], ["Flask"], ["Google Gemini"], ["TF‑IDF retrieval"]] },
  { title: "Maker", links: [[AUTHOR.name, AUTHOR.url]] },
];

export default function Footer() {
  return (
    <footer className="relative mt-32 overflow-hidden">
      <div className="mx-auto max-w-[1180px] px-5 pt-16 sm:px-8">
        <div className="flex flex-col justify-between gap-12 lg:flex-row">
          <div className="max-w-[340px]">
            <Wordmark size={32} />
            <p className="mt-5 text-[16px] leading-snug text-dim">
              Upload a PDF, ask it anything, and see exactly which page the answer came from.
            </p>
            <div className="mt-6 flex items-center gap-2">
              <motion.a
                href={AUTHOR.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="LinkedIn"
                whileHover={{ y: -4, rotate: -6, backgroundColor: "rgb(31 143 255)", color: "#fff" }}
                transition={{ type: "spring", stiffness: 400, damping: 16 }}
                className="grid h-11 w-11 place-items-center rounded-2xl bg-ink/[.05]"
              >
                <Linkedin className="h-[18px] w-[18px]" />
              </motion.a>
              <motion.button
                onClick={() => scrollToHash("#top")}
                aria-label="Back to top"
                whileHover={{ y: -4, rotate: 6, backgroundColor: "rgb(20 17 15)", color: "#fff" }}
                transition={{ type: "spring", stiffness: 400, damping: 16 }}
                className="grid h-11 w-11 place-items-center rounded-2xl bg-ink/[.05]"
              >
                <ArrowUp className="h-[18px] w-[18px]" />
              </motion.button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-x-14 gap-y-10 sm:grid-cols-3">
            {COLUMNS.map((c) => (
              <div key={c.title}>
                <h4 className="display text-[18px] tracking-[-0.04em]">{c.title}</h4>
                <ul className="mt-4 space-y-2.5">
                  {c.links.map(([label, href]) => (
                    <li key={label}>
                      {href ? (
                        <a
                          href={href}
                          onClick={href.startsWith("#") ? (e) => { e.preventDefault(); scrollToHash(href); } : undefined}
                          target={href.startsWith("http") ? "_blank" : undefined}
                          rel="noopener noreferrer"
                          className="text-[15px] text-dim transition-colors hover:text-ink"
                        >
                          {label}
                        </a>
                      ) : (
                        <span className="text-[15px] text-dim">{label}</span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-12 flex items-center justify-between border-t border-ink/[.09] pt-5 text-[13.5px] text-dim">
          <span>© {new Date().getFullYear()} PDFChat</span>
          <span className="inline-flex items-center gap-1.5">
            Made with <Heart className="h-3.5 w-3.5" /> by{" "}
            <a href={AUTHOR.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-ink hover:underline">
              {AUTHOR.name}
            </a>
          </span>
        </div>
      </div>

      {/* the stream */}
      <div className="relative mt-2 h-[440px] sm:h-[520px]">
        <Stream />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-bg to-transparent" />
        <p className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 text-[12px] font-medium text-ink/35">
          Move around. Click anywhere.
        </p>
      </div>
    </footer>
  );
}
