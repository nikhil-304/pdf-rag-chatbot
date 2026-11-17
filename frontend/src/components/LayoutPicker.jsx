import React from "react";
import { motion } from "framer-motion";
import { Columns2, MessageCircle } from "lucide-react";
import { ease, spring } from "./ui";

/* tiny animated previews of each layout */
const loop = (delay = 0, dur = 4.2) => ({ duration: dur, repeat: Infinity, ease: "easeInOut", delay, times: [0, 0.12, 0.8, 1] });
const Pop = ({ children, delay, className = "", x = 0 }) => (
  <motion.div
    className={className}
    initial={{ opacity: 0, y: 8, x }}
    animate={{ opacity: [0, 1, 1, 0], y: [8, 0, 0, -4], x: [x, 0, 0, 0] }}
    transition={loop(delay)}
  />
);

function SplitPreview() {
  return (
    <div className="flex h-full gap-1.5 p-2">
      <div className="flex w-[46%] flex-col justify-end gap-1.5 rounded-lg bg-bg p-2">
        <Pop delay={0} className="ml-auto h-3 w-[70%] rounded-full bg-ink/[.16]" />
        <Pop delay={0.5} className="h-6 w-[85%] rounded-xl bg-ink/[.09]" />
        <Pop delay={1.1} className="ml-auto h-3 w-[55%] rounded-full bg-ink/[.16]" />
        <div className="mt-1 h-3.5 rounded-full bg-white shadow-[0_0_0_1px_rgb(var(--ink)/.1)]" />
      </div>
      <div className="relative flex-1 overflow-hidden rounded-lg bg-white p-2.5 shadow-[0_0_0_1px_rgb(var(--ink)/.08)]">
        <div className="mb-2 h-1.5 w-1/3 rounded-full bg-tomato/70" />
        {[90, 100, 78, 96, 60, 92, 70].map((w, i) => (
          <div key={i} className="relative mb-1.5 h-1.5 rounded-full bg-ink/[.1]" style={{ width: `${w}%` }}>
            {i === 3 && (
              <motion.span
                className="absolute -inset-y-[2px] left-0 w-full origin-left rounded-full bg-sun/70"
                animate={{ scaleX: [0, 0, 1, 1, 0] }}
                transition={{ duration: 4.2, repeat: Infinity, times: [0, 0.3, 0.45, 0.85, 1], ease: "easeOut" }}
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function FocusPreview() {
  return (
    <div className="relative flex h-full flex-col items-center justify-end gap-1.5 p-2.5">
      <Pop delay={0} x={14} className="ml-auto flex h-7 w-[46%] items-center gap-1 rounded-lg bg-ink px-1.5">
        <span className="h-3.5 w-3 rounded-[3px] bg-tomato" />
        <span className="h-1.5 flex-1 rounded-full bg-white/50" />
      </Pop>
      <Pop delay={0.5} className="ml-auto h-3 w-[58%] rounded-full bg-ink/[.16]" />
      <Pop delay={1.1} className="mr-auto h-8 w-[78%] rounded-xl bg-ink/[.09]" />
      <div className="mt-1 flex h-4 w-[82%] items-center rounded-full bg-white px-2 shadow-[0_0_0_1px_rgb(var(--ink)/.1)]">
        <span className="h-1.5 w-1/3 rounded-full bg-ink/[.12]" />
        <span className="ml-auto h-2.5 w-2.5 rounded-full bg-ink" />
      </div>
    </div>
  );
}

const OPTIONS = [
  {
    id: "split",
    Icon: Columns2,
    title: "Side by side",
    text: "Your PDF on one side, the chat on the other. Click a citation and the page opens right next to the answer.",
    Preview: SplitPreview,
    tint: "sky",
  },
  {
    id: "focus",
    Icon: MessageCircle,
    title: "Just chat",
    text: "A clean, full-width conversation. Your PDF sits on top as an attachment and opens in a drawer when you need it.",
    Preview: FocusPreview,
    tint: "mint",
  },
];

/** First-run bento: pick how the chat page is laid out. */
export default function LayoutPicker({ onPick }) {
  return (
    <motion.div
      className="fixed inset-0 z-[60] grid place-items-center overflow-y-auto bg-bg/85 p-4 backdrop-blur-md"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.3 } }}
      data-lenis-prevent
    >
      <div className="w-full max-w-[860px] py-6">
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease }} className="text-center">
          <p className="text-[13px] font-semibold uppercase tracking-[.14em] text-faint">Your PDF is ready</p>
          <h2 className="display mt-2 text-[clamp(28px,4vw,42px)]">How do you want to chat?</h2>
          <p className="mx-auto mt-2 max-w-[420px] text-[15px] text-dim">Pick a layout. You can switch any time from the top bar.</p>
        </motion.div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {OPTIONS.map(({ id, Icon, title, text, Preview, tint }, i) => (
            <motion.button
              key={id}
              onClick={() => onPick(id)}
              initial={{ opacity: 0, y: 28, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ ...spring, delay: 0.15 + i * 0.1 }}
              whileHover={{ y: -6 }}
              whileTap={{ scale: 0.98 }}
              className="group rounded-[28px] bg-white p-3 text-left shadow-[0_0_0_1px_rgb(var(--ink)/.08),0_24px_40px_-24px_rgb(var(--ink)/.35)] transition-shadow hover:shadow-[0_0_0_2px_rgb(var(--ink)),0_30px_50px_-24px_rgb(var(--ink)/.45)]"
            >
              <div className="aspect-[16/10] overflow-hidden rounded-[20px]" style={{ background: `rgb(var(--${tint}) / .14)` }}>
                <Preview />
              </div>
              <div className="flex items-start gap-3 px-2 pb-2 pt-4">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl" style={{ background: `rgb(var(--${tint}) / .2)`, color: `rgb(var(--${tint}))` }}>
                  <Icon className="h-[18px] w-[18px]" strokeWidth={2.2} />
                </span>
                <div>
                  <h3 className="text-[17px] font-semibold tracking-tight">{title}</h3>
                  <p className="mt-1 text-[14px] leading-snug text-dim">{text}</p>
                </div>
              </div>
            </motion.button>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
