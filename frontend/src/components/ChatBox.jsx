import React, { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowUp, BookOpen, CalendarClock, Check, Copy, FileText, ListChecks, Lightbulb, PanelRightOpen, TriangleAlert } from "lucide-react";
import { askQuestion } from "../api";
import { adsEnabled, makerCardEnabled } from "../ads";
import AdCard from "./AdCard";
import MakerCard from "./MakerCard";
import TipJar from "./TipJar";
import { Logo, Kbd, ease, formatBytes } from "./ui";

/* ── tiny markdown: **bold**, `code`, bullets, numbered lists, headings ── */
function inline(text) {
  const out = [];
  const re = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let last = 0;
  let m;
  let k = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const t = m[0];
    out.push(t.startsWith("**") ? <strong key={k++}>{t.slice(2, -2)}</strong> : <code key={k++}>{t.slice(1, -1)}</code>);
    last = m.index + t.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

function Markdown({ text, tail }) {
  const blocks = [];
  let list = null;
  const flush = () => {
    if (list) blocks.push(list);
    list = null;
  };
  for (const raw of text.split("\n")) {
    const line = raw.trimEnd();
    const ul = line.match(/^\s*[-*•]\s+(.*)/);
    const ol = line.match(/^\s*\d+[.)]\s+(.*)/);
    const h = line.match(/^#{1,6}\s+(.*)/);
    if (ul || ol) {
      const type = ul ? "ul" : "ol";
      if (!list || list.type !== type) {
        flush();
        list = { type, items: [] };
      }
      list.items.push((ul || ol)[1]);
    } else if (!line.trim()) {
      flush();
    } else {
      flush();
      blocks.push({ type: h ? "h" : "p", text: h ? h[1] : line });
    }
  }
  flush();

  return (
    <div className="prose-chat">
      {blocks.map((b, i) => {
        const end = i === blocks.length - 1 ? tail : null;
        const item = (t, j) => (
          <li key={j}>
            {inline(t)}
            {j === b.items.length - 1 && end}
          </li>
        );
        if (b.type === "ul") return <ul key={i}>{b.items.map(item)}</ul>;
        if (b.type === "ol") return <ol key={i}>{b.items.map(item)}</ol>;
        if (b.type === "h") return <h4 key={i}>{inline(b.text)}{end}</h4>;
        return <p key={i}>{inline(b.text)}{end}</p>;
      })}
    </div>
  );
}

/** Reveals text word by word so replies feel written, not dumped. */
function Typed({ text, onTick, onDone, tail }) {
  const words = useRef(text.split(/(\s+)/));
  const [n, setN] = useState(0);
  useEffect(() => {
    if (n >= words.current.length) onDone?.();
  }, [n]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const total = words.current.length;
    if (n >= total) return;
    const step = Math.max(1, Math.ceil(total / 90));
    const t = setTimeout(() => {
      setN((v) => Math.min(total, v + step));
      onTick?.();
    }, 16);
    return () => clearTimeout(t);
  }, [n, onTick]);
  return <Markdown text={words.current.slice(0, n).join("")} tail={n >= words.current.length ? tail : null} />;
}


const SUGGESTIONS = [
  { t: "Summarize this PDF", Icon: BookOpen, c: "sky", r: -1.5 },
  { t: "Key takeaways", Icon: ListChecks, c: "mint", r: 1.5 },
  { t: "Explain simply", Icon: Lightbulb, c: "tomato", r: -1 },
  { t: "Main topics", Icon: FileText, c: "sun", r: 1.5 },
  { t: "Important details", Icon: TriangleAlert, c: "lilac", r: -1.2 },
];

const PHASES = ["Searching passages", "Reading the closest matches", "Thinking", "Writing the answer"];

/** While an answer is being prepared: one quiet shimmering line that moves through the stages. */
function Thinking() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((v) => Math.min(v + 1, PHASES.length - 1)), 1700);
    return () => clearInterval(t);
  }, []);
  return (
    <motion.div
      role="status"
      aria-live="polite"
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, transition: { duration: 0.2 } }}
      transition={{ duration: 0.35, ease }}
      className="py-1"
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.p
          key={i}
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -5 }}
          transition={{ duration: 0.25 }}
          className="shimmer-text text-[15.5px] font-medium"
        >
          {PHASES[i]}…
        </motion.p>
      </AnimatePresence>
    </motion.div>
  );
}

/** Empty state: heading and sticker-like starter questions. */
function Welcome({ onAsk }) {
  return (
    <div className="flex flex-col items-center pb-6 text-center">
      <motion.h2 initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease, delay: 0.35 }} className="display text-[clamp(32px,4.4vw,48px)]">
        Ask this PDF <span className="text-sky">anything.</span>
      </motion.h2>
      <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8, delay: 0.6 }} className="mt-2.5 text-[15.5px] text-dim">
        Grab a starter, or just type below.
      </motion.p>

      <div className="mt-6 flex max-w-[540px] flex-wrap justify-center gap-2.5 px-2 sm:mt-7 sm:gap-3">
        {SUGGESTIONS.map(({ t, Icon, c, r }, i) => (
          <motion.button
            key={t}
            onClick={() => onAsk(t)}
            initial={{ opacity: 0, y: 18, scale: 0.9, rotate: 0 }}
            animate={{ opacity: 1, y: 0, scale: 1, rotate: r }}
            transition={{ type: "spring", stiffness: 280, damping: 22, delay: 0.55 + i * 0.06 }}
            whileHover={{ rotate: 0, y: -4, scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="flex items-center gap-1.5 rounded-full py-1.5 pl-2 pr-3 text-[13px] font-semibold sm:gap-2 sm:py-2 sm:pl-2.5 sm:pr-4 sm:text-[14px]"
            style={{ background: `rgb(var(--${c}) / .16)`, boxShadow: `0 0 0 1px rgb(var(--${c}) / .35)` }}
          >
            <span className="grid h-5 w-5 place-items-center rounded-full bg-white/80 sm:h-6 sm:w-6" style={{ color: `rgb(var(--${c}))` }}>
              <Icon className="h-3 w-3 sm:h-3.5 sm:w-3.5" strokeWidth={2.4} />
            </span>
            {t}
          </motion.button>
        ))}
      </div>
    </div>
  );
}

const msgIn = {
  initial: { opacity: 0, y: 16, scale: 0.97 },
  animate: { opacity: 1, y: 0, scale: 1 },
  transition: { type: "spring", stiffness: 360, damping: 26 },
};

/** The attached PDF: a red page tile + name. Used in the composer and above the first question. */
function PdfTile() {
  return (
    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-b from-[#f2473f] to-[#d12620] shadow-[inset_0_1px_0_rgb(255_255_255/.35),0_8px_14px_-8px_rgba(209,38,32,.8)]">
      <FileText className="h-5 w-5 text-white" strokeWidth={2.2} />
    </span>
  );
}

/** Copy the answer as plain text. */
function CopyButton({ text }) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setDone(true);
      setTimeout(() => setDone(false), 1600);
    } catch {
      /* clipboard blocked: nothing to do */
    }
  };
  return (
    <button
      onClick={copy}
      aria-label={done ? "Copied" : "Copy answer"}
      className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-[12.5px] font-medium text-faint transition-colors hover:bg-ink/[.06] hover:text-ink"
    >
      {done ? <Check className="h-4 w-4 text-ok" strokeWidth={2.4} /> : <Copy className="h-4 w-4" strokeWidth={2} />}
      {done && <span className="text-ok">Copied</span>}
    </button>
  );
}

/** A small citation pill, shown inline at the end of the answer. Clicking it opens that page. */
function SourceChip({ s, showName, onCite }) {
  return (
    <button
      onClick={() => onCite?.(Number(s.page) || 1)}
      title={`${s.filename}, page ${s.page}`}
      className="mx-0.5 inline-flex max-w-[260px] translate-y-[-1px] items-center gap-1.5 whitespace-nowrap rounded-full bg-ink/[.07] px-2.5 py-[3px] align-middle text-[12px] font-medium leading-none text-ink/70 transition-colors hover:bg-ink/[.13] hover:text-ink"
    >
      <FileText className="h-3.5 w-3.5 shrink-0 text-ink/50" strokeWidth={2} />
      {showName && <span className="min-w-0 truncate">{s.filename}</span>}
      <span className="shrink-0">{showName ? `· p.${s.page}` : `p.${s.page}`}</span>
    </button>
  );
}

/** An answer: one plain white box with source pills at the end of the text; the copy button sits under it. */
function Answer({ m, onCite, followTyping, showAd, question, onAdShown }) {
  const [typed, setTyped] = useState(!m.fresh);
  const sources = [...(m.sources || [])].sort((a, b) => (Number(a.page) || 0) - (Number(b.page) || 0));
  const oneFile = new Set(sources.map((x) => x.filename)).size === 1;
  const tail =
    sources.length > 0 ? (
      <>
        {" "}
        {sources.map((x, i) => (
          <SourceChip key={`${x.filename}-${x.page}`} s={x} showName={!oneFile || i === 0} onCite={onCite} />
        ))}
      </>
    ) : null;
  return (
    <motion.article initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease }}>
      <div className="min-w-0">
        {m.fresh ? <Typed text={m.text} onTick={followTyping} onDone={() => setTyped(true)} tail={tail} /> : <Markdown text={m.text} tail={tail} />}

        {typed && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }} className="-ml-2 mt-2 flex items-center">
            <CopyButton text={m.text} />
          </motion.div>
        )}

        {/* sponsored / maker slot: only under the latest answer, and only once it has finished writing */}
        {showAd && typed && (adsEnabled() ? <AdCard question={question} onShown={onAdShown} /> : <MakerCard onShown={onAdShown} />)}
      </div>
    </motion.article>
  );
}

export default function ChatBox({ enabled, messages, addMessage, onCite, attachment }) {
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(false);
  const scroller = useRef(null);
  const area = useRef(null);
  const stick = useRef(true);

  const toBottom = (smooth = true) => {
    const el = scroller.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: smooth ? "smooth" : "auto" });
  };
  const followTyping = () => stick.current && toBottom(false);

  const visible = messages.filter((m) => m.role !== "System" || m.tone === "error");
  const showAds = adsEnabled() || makerCardEnabled();
  const lastAnswerIdx = messages.reduce((acc, m, i) => (m.role === "Assistant" ? i : acc), -1);

  // only follow the conversation once there is one (the welcome screen must stay at the top)
  useEffect(() => {
    stick.current = true;
    if (visible.length || loading) toBottom();
  }, [messages.length, loading]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const t = area.current;
    if (!t) return;
    t.style.height = "auto";
    t.style.height = Math.min(t.scrollHeight, 160) + "px";
  }, [q]);

  // "/" focuses the composer
  useEffect(() => {
    const on = (e) => {
      const tag = document.activeElement?.tagName;
      if (e.key === "/" && tag !== "TEXTAREA" && tag !== "INPUT") {
        e.preventDefault();
        area.current?.focus();
      }
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, []);

  const send = async (text) => {
    const question = (text ?? q).trim();
    if (!question || loading || !enabled) return;
    setQ("");
    addMessage("You", question);
    setLoading(true);
    try {
      const res = await askQuestion(question, 5);
      const seen = new Set();
      const sources = (res.sources || []).filter((s) => {
        const key = `${s.filename}:${s.page}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
      addMessage("Assistant", String(res.answer ?? ""), { sources, fresh: true });
    } catch (err) {
      console.error(err);
      addMessage("System", err.message || "Something went wrong.", { tone: "error" });
    } finally {
      setLoading(false);
    }
  };

  const onKey = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
    if (e.key === "Escape") e.currentTarget.blur();
  };

  const canSend = !!q.trim() && !loading;
  const firstYou = messages.find((m) => m.role === "You")?.id;
  const stripVisible = !!attachment && firstYou === undefined;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div
        ref={scroller}
        onScroll={(e) => {
          const el = e.currentTarget;
          stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
        }}
        data-lenis-prevent
        className="thin-scroll fade-y flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain"
      >
        <div className={`mx-auto flex w-full max-w-[720px] flex-1 flex-col gap-6 px-5 py-6 ${visible.length === 0 && !loading ? "justify-center pt-12" : ""}`}>
          {visible.length === 0 && !loading && <Welcome onAsk={send} />}

          {messages.map((m) => {
            if (m.role === "You")
              return (
                <motion.div key={m.id} {...msgIn} className="flex flex-col items-end gap-2">
                  {attachment && m.id === firstYou && (
                    <motion.button
                      initial={{ opacity: 0, y: -22, scale: 0.92 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ type: "spring", stiffness: 240, damping: 15, delay: 0.1 }}
                      onClick={attachment.onOpen}
                      title="Open document"
                      className="flex items-center gap-3 rounded-2xl bg-white p-2 pr-5 text-left shadow-[0_0_0_1px_rgb(var(--ink)/.08),0_16px_26px_-16px_rgb(var(--ink)/.5)]"
                    >
                      <PdfTile />
                      <span className="min-w-0">
                        <span className="block max-w-[240px] truncate text-[14px] font-semibold">{attachment.file.name}</span>
                        <span className="tnum block text-[12px] text-faint">PDF · {formatBytes(attachment.file.size)}</span>
                      </span>
                    </motion.button>
                  )}
                  <div className="max-w-[86%] whitespace-pre-wrap break-words rounded-[22px] rounded-br-lg bg-ink/[.06] px-[18px] py-2.5 text-[15.5px] leading-relaxed text-ink">
                    {m.text}
                  </div>
                </motion.div>
              );

            if (m.role === "System")
              return m.tone === "error" ? (
                <motion.div key={m.id} {...msgIn} className="rounded-2xl bg-tomato/10 px-4 py-3 text-[14px] font-medium leading-snug text-tomato [overflow-wrap:anywhere]">
                  {m.text}
                </motion.div>
              ) : null;

            const idx = messages.indexOf(m);
            const asked = [...messages.slice(0, idx)].reverse().find((x) => x.role === "You")?.text || "";
            return (
              <Answer
                key={m.id}
                m={m}
                onCite={onCite}
                followTyping={followTyping}
                showAd={showAds && idx === lastAnswerIdx && !loading}
                question={asked}
                onAdShown={() => setTimeout(() => stick.current && toBottom(), 60)}
              />
            );
          })}

          <AnimatePresence>{loading && <Thinking key="thinking" />}</AnimatePresence>
        </div>
      </div>

      {/* composer: a glowing ring lights up while you type */}
      <div className="shrink-0 px-5 pb-4 pt-1">
        <div className="mx-auto max-w-[720px]">
          <div className="group relative rounded-[30px] p-[2px]">
            <div className="relative rounded-[28px] bg-white p-2 shadow-[0_0_0_1px_rgb(var(--ink)/.08),0_24px_40px_-22px_rgb(var(--ink)/.4)] transition-shadow duration-300 group-focus-within:shadow-[0_0_0_1px_rgb(var(--ink)/.28),0_24px_40px_-22px_rgb(var(--ink)/.4)]">
              <AnimatePresence initial={false}>
                {stripVisible && (
                  <motion.button
                    key="strip"
                    onClick={attachment.onOpen}
                    initial={{ opacity: 0, height: 0, marginBottom: 0 }}
                    animate={{ opacity: 1, height: "auto", marginBottom: 6 }}
                    exit={{ opacity: 0, y: -36, scale: 0.94, transition: { duration: 0.3 } }}
                    transition={{ type: "spring", stiffness: 300, damping: 26 }}
                    className="flex w-full items-center gap-3 overflow-hidden rounded-[20px] bg-ink/[.045] p-2 pr-4 text-left"
                  >
                    <PdfTile />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[14px] font-semibold">{attachment.file.name}</span>
                      <span className="tnum block text-[12px] text-faint">PDF · {formatBytes(attachment.file.size)} · attached</span>
                    </span>
                    <PanelRightOpen className="h-4 w-4 shrink-0 text-faint" />
                  </motion.button>
                )}
              </AnimatePresence>
              <div className="flex items-end gap-2">
              <span className="mb-[9px] ml-2 shrink-0">
                <Logo size={26} />
              </span>
              <textarea
                ref={area}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={onKey}
                rows={1}
                disabled={!enabled}
                placeholder="Ask about your document…"
                className="max-h-40 min-h-[44px] flex-1 resize-none bg-transparent px-1.5 py-2.5 text-[15.5px] outline-none placeholder:text-faint"
              />
              <motion.button
                onClick={() => send()}
                disabled={!canSend}
                aria-label="Send"
                animate={{ scale: canSend ? 1 : 0.9, opacity: canSend ? 1 : 0.35 }}
                whileHover={canSend ? { scale: 1.1, rotate: -8 } : {}}
                whileTap={canSend ? { scale: 0.88 } : {}}
                transition={{ type: "spring", stiffness: 420, damping: 20 }}
                className="bubble-pdf grid h-11 w-11 shrink-0 place-items-center rounded-full text-white shadow-[0_10px_18px_-8px_rgba(211,35,29,.75)]"
              >
                <ArrowUp className="h-[18px] w-[18px]" strokeWidth={2.8} />
              </motion.button>
              </div>
            </div>
          </div>
          <p className="mt-2 hidden items-center justify-center gap-4 text-[12px] text-faint sm:flex">
            <span className="inline-flex items-center gap-1.5"><Kbd>/</Kbd> focus</span>
            <span className="inline-flex items-center gap-1.5"><Kbd>↵</Kbd> send</span>
            <span className="inline-flex items-center gap-1.5"><Kbd>⇧ ↵</Kbd> new line</span>
          </p>
          <TipJar />
        </div>
      </div>
    </div>
  );
}
