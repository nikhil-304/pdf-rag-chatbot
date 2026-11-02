import React, { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence, useMotionValue, useSpring, useTransform } from "framer-motion";
import { FileText, ArrowUp } from "lucide-react";
import { Logo, Kbd, useInView, ease } from "./ui";

const QUESTION = "How did revenue change in Q3?";
const ANSWER = ["Revenue", "grew", "18%", "quarter", "over", "quarter,", "driven", "mostly", "by", "the", "enterprise", "tier.", "Churn", "also", "fell", "to", "2.1%."];

/** A page of a believable quarterly report. The highlighted sentence is what the demo cites. */
function ReportPage({ hl, hlRef }) {
  return (
    <div className="relative w-full max-w-[300px] rounded-[3px] bg-white px-6 pb-5 pt-6 shadow-[0_1px_2px_rgb(0_0_0/.08),0_18px_40px_-14px_rgb(0_0_0/.28)]">
      <div className="flex items-center justify-between text-[6.5px] font-semibold uppercase tracking-[0.14em] text-faint">
        <span>Northwind Ltd.</span>
        <span>Quarterly report</span>
      </div>
      <h4 className="mt-4 text-[15px] font-semibold leading-tight tracking-[-0.03em]">Q3 Financial Review</h4>
      <p className="mt-0.5 text-[7px] text-faint">Fiscal year 2025 · Prepared by Finance</p>

      <h5 className="mt-4 text-[8.5px] font-semibold tracking-[-0.01em]">1. Executive summary</h5>
      <p className="mt-1.5 text-[7.2px] leading-[1.65] text-ink/70">
        Third-quarter results came in ahead of plan across all three segments.{" "}
        <span className="relative">
          <span
            className="absolute inset-x-[-1px] bottom-[0.05em] top-[0.1em] origin-left rounded-[1px] bg-hl transition-transform duration-700"
            style={{ transform: `scaleX(${hl ? 1 : 0})`, transitionTimingFunction: "cubic-bezier(.22,1,.36,1)" }}
          />
          <span ref={hlRef} className="relative text-ink">
            Revenue grew 18% quarter over quarter, driven mostly by the enterprise tier
          </span>
        </span>
        , while operating expenses rose just 4%. Customer churn fell to 2.1%, the lowest level in six quarters.
      </p>

      <h5 className="mt-3.5 text-[8.5px] font-semibold tracking-[-0.01em]">2. Segment performance</h5>
      <p className="mt-1.5 text-[7.2px] leading-[1.65] text-ink/70">
        Enterprise accounts contributed 61% of new bookings, up from 54% in Q2. Mid-market renewals held steady, and
        self-serve growth slowed as expected following the July pricing change.
      </p>

      {/* tiny bar chart */}
      <div className="mt-3 flex items-end gap-3 rounded-[3px] border border-ink/[.07] px-3 pb-2 pt-3">
        {[
          ["Q1", 52],
          ["Q2", 61],
          ["Q3", 72],
        ].map(([q, h], i) => (
          <div key={q} className="flex flex-1 flex-col items-center gap-1">
            <div className="flex h-12 w-full items-end">
              <div className={`w-full rounded-t-[2px] ${i === 2 ? "bg-accent" : "bg-ink/15"}`} style={{ height: `${h}%` }} />
            </div>
            <span className="text-[6px] text-faint">{q}</span>
          </div>
        ))}
      </div>
      <p className="mt-1 text-[6px] text-faint">Figure 2. Net revenue by quarter ($M)</p>

      <div className="mt-3 flex justify-between text-[6px] text-faint">
        <span>Confidential</span>
        <span className="tnum">7 / 24</span>
      </div>

      <AnimatePresence>
        {hl && (
          <motion.span
            initial={{ opacity: 0, y: 6, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35, ease }}
            className="absolute left-5 top-[88px] rounded-md bg-ink px-1.5 py-0.5 text-[8px] font-medium text-white shadow-lg"
          >
            Cited · p. 7
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function ProductWindow({ fill = false }) {
  const root = useRef(null);
  const cont = useRef(null);
  const chip = useRef(null);
  const hlRef = useRef(null);
  const inView = useInView(root);

  const [q, setQ] = useState(0);
  const [a, setA] = useState(0);
  const [stage, setStage] = useState("idle");
  const [hl, setHl] = useState(false);
  const [press, setPress] = useState(false);
  const [cursor, setCursor] = useState({ x: 0, y: 0, vis: false });

  useEffect(() => {
    if (!inView) return;
    let dead = false;
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const rel = (el, fx = 0.5, fy = 0.5) => {
      const c = cont.current.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      return { x: r.left - c.left + r.width * fx, y: r.top - c.top + r.height * fy };
    };

    (async () => {
      while (!dead) {
        setQ(0);
        setA(0);
        setHl(false);
        setStage("idle");
        const c = cont.current.getBoundingClientRect();
        setCursor({ x: c.width * 0.86, y: c.height * 0.9, vis: false });
        await wait(900);
        if (dead) return;
        setStage("typing");
        for (let i = 1; i <= QUESTION.length && !dead; i++) {
          setQ(i);
          await wait(26 + Math.random() * 34);
        }
        await wait(300);
        setStage("thinking");
        await wait(1500);
        setStage("answering");
        for (let w = 1; w <= ANSWER.length && !dead; w++) {
          setA(w);
          await wait(55 + Math.random() * 45);
        }
        setStage("done");
        await wait(700);
        if (dead || !chip.current) return;
        setCursor((p) => ({ ...p, vis: true }));
        await wait(120);
        setCursor({ ...rel(chip.current, 0.45, 0.6), vis: true });
        await wait(1100);
        setPress(true);
        await wait(150);
        setPress(false);
        setHl(true);
        await wait(700);
        if (hlRef.current) setCursor({ ...rel(hlRef.current, 0.55, 0.9), vis: true });
        await wait(4200);
        setCursor((p) => ({ ...p, vis: false }));
        await wait(600);
      }
    })();
    return () => {
      dead = true;
    };
  }, [inView]);

  const done = stage === "answering" || stage === "done";

  return (
    <div ref={root} className={`relative ${fill ? "h-full" : ""}`}>
      <div
        ref={cont}
        className={`relative overflow-hidden rounded-[20px] bg-white text-left shadow-[0_0_0_1px_rgb(17_17_19/.08),0_2px_4px_rgb(17_17_19/.04),0_50px_100px_-30px_rgb(17_17_19/.35)] ${
          fill ? "flex h-full flex-col" : ""
        }`}
      >
        {/* title bar */}
        <div className="flex h-11 items-center justify-between border-b border-ink/[.07] bg-white px-3.5">
          <div className="flex items-center gap-3">
            <Logo size={18} />
            <span className="h-4 w-px bg-ink/10" />
            <span className="flex items-center gap-1.5 rounded-md bg-paper py-1 pl-2 pr-2.5 text-[12px] font-medium">
              <FileText className="h-3.5 w-3.5 text-danger" strokeWidth={2} />
              Q3 Financial Review.pdf
            </span>
          </div>
          <span className="hidden items-center gap-1.5 text-[11.5px] text-dim sm:flex">
            <span className="h-1.5 w-1.5 rounded-full bg-ok" />
            Indexed · <span className="tnum">24</span> pages
          </span>
        </div>

        <div className={`grid grid-cols-1 sm:grid-cols-[1.1fr_1fr] ${fill ? "min-h-0 flex-1" : "h-[440px]"}`}>
          {/* document */}
          <div className="hidden justify-center overflow-hidden bg-paper px-5 pt-5 sm:flex">
            <ReportPage hl={hl} hlRef={hlRef} />
          </div>

          {/* chat */}
          <div className="flex min-h-0 flex-col border-l border-ink/[.07]">
            <div className="flex-1 space-y-4 overflow-hidden px-4 pt-5">
              <AnimatePresence>
                {stage !== "idle" && (
                  <motion.div
                    key="q"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, ease }}
                    className="ml-auto w-fit max-w-[88%] rounded-2xl rounded-br-md bg-paper px-3.5 py-2 text-[13px] leading-snug"
                  >
                    <span className={stage === "typing" ? "caret" : ""}>{QUESTION.slice(0, q)}</span>
                  </motion.div>
                )}
              </AnimatePresence>

              <AnimatePresence mode="wait">
                {stage === "thinking" && (
                  <motion.div
                    key="think"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0, y: -4 }}
                    className="flex items-center gap-2.5"
                  >
                    <Logo size={20} />
                    <span className="shimmer-text text-[12.5px] font-medium">Searching 24 pages…</span>
                  </motion.div>
                )}
                {done && (
                  <motion.div key="a" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease }} className="flex gap-2.5">
                    <div className="mt-0.5 shrink-0">
                      <Logo size={20} />
                    </div>
                    <div className="min-w-0">
                      <p className={`text-[13px] leading-[1.6] text-ink/85 ${stage === "answering" ? "caret" : ""}`}>
                        {ANSWER.slice(0, a).map((w, i) => (
                          <React.Fragment key={i}>
                            {w === "18%" ? <strong className="font-semibold text-ink">{w}</strong> : w}{" "}
                          </React.Fragment>
                        ))}
                      </p>
                      {stage === "done" && (
                        <motion.button
                          ref={chip}
                          initial={{ opacity: 0, scale: 0.85 }}
                          animate={{ opacity: 1, scale: press ? 0.93 : 1 }}
                          transition={{ type: "spring", stiffness: 500, damping: 24 }}
                          className={`mt-2.5 inline-flex items-center gap-1.5 rounded-md py-1 pl-1.5 pr-2 text-[11.5px] font-medium ring-1 transition-colors ${
                            hl ? "bg-accent/10 text-accent ring-accent/30" : "bg-white text-dim ring-ink/10"
                          }`}
                        >
                          <FileText className="h-3 w-3" />
                          Q3 Financial Review · p. 7
                        </motion.button>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="p-3">
              <div className="flex items-center gap-2 rounded-xl bg-white py-1.5 pl-3.5 pr-1.5 shadow-[0_0_0_1px_rgb(17_17_19/.1),0_2px_6px_-2px_rgb(17_17_19/.1)]">
                <span className="min-w-0 flex-1 truncate whitespace-nowrap text-[12.5px] text-faint">Ask about this document…</span>
                <Kbd>/</Kbd>
                <span className="grid h-7 w-7 place-items-center rounded-lg bg-ink/[.08] text-faint">
                  <ArrowUp className="h-3.5 w-3.5" strokeWidth={2.4} />
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* cursor */}
        <motion.div
          className="pointer-events-none absolute left-0 top-0 z-20"
          animate={{ x: cursor.x, y: cursor.y, opacity: cursor.vis ? 1 : 0 }}
          transition={{ x: { type: "spring", stiffness: 70, damping: 16 }, y: { type: "spring", stiffness: 70, damping: 16 }, opacity: { duration: 0.3 } }}
        >
          <svg width="18" height="20" viewBox="0 0 18 20" className="drop-shadow-md">
            <path d="M2 1.5l13 8.2-5.6 1.3 3.3 6.3-2.6 1.3-3.2-6.4L2 16.2z" fill="rgb(17 17 19)" stroke="#fff" strokeWidth="1.5" strokeLinejoin="round" />
          </svg>
          <span className="ml-3 -mt-0.5 inline-block rounded-md rounded-tl-none bg-accent px-1.5 py-0.5 text-[10px] font-medium text-white">You</span>
        </motion.div>
      </div>
    </div>
  );
}
