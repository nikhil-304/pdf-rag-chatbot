import React, { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowUp, Bookmark, BookOpen, CalendarClock, FileText, ListChecks, Lightbulb, PanelRightOpen, TriangleAlert } from "lucide-react";
import { askQuestion } from "../api";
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

function Markdown({ text }) {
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
        if (b.type === "ul") return <ul key={i}>{b.items.map((t, j) => <li key={j}>{inline(t)}</li>)}</ul>;
        if (b.type === "ol") return <ol key={i}>{b.items.map((t, j) => <li key={j}>{inline(t)}</li>)}</ol>;
        if (b.type === "h") return <h4 key={i}>{inline(b.text)}</h4>;
        return <p key={i}>{inline(b.text)}</p>;
      })}
    </div>
  );
}

/** Reveals text word by word so replies feel written, not dumped. */
function Typed({ text, onTick }) {
  const words = useRef(text.split(/(\s+)/));
  const [n, setN] = useState(0);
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
  return <Markdown text={words.current.slice(0, n).join("")} />;
}


const SUGGESTIONS = [
  { t: "Summarize this document", Icon: BookOpen, c: "sky", r: -3 },
  { t: "What are the key takeaways?", Icon: ListChecks, c: "mint", r: 2 },
  { t: "List any dates, numbers or deadlines", Icon: CalendarClock, c: "tomato", r: -1.5 },
  { t: "Anything risky or unusual?", Icon: TriangleAlert, c: "sun", r: 3 },
  { t: "Quiz me on this", Icon: Lightbulb, c: "lilac", r: -2.5 },
];

const PHASES = ["Searching passages", "Reading the closest matches", "Writing an answer"];
const card = "shadow-[0_0_0_1px_rgb(var(--ink)/.07),0_18px_36px_-22px_rgb(var(--ink)/.4)]";

/** A little page being scanned while the answer is found. */
function Thinking() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((v) => Math.min(v + 1, PHASES.length - 1)), 1500);
    return () => clearInterval(t);
  }, []);
  return (
    <motion.div
      initial={{ opacity: 0, y: 14, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -8, transition: { duration: 0.2 } }}
      className={`flex w-fit items-center gap-4 rounded-[22px] bg-white py-3 pl-3.5 pr-6 ${card}`}
    >
      <div className="relative h-[52px] w-[40px] shrink-0 overflow-hidden rounded-md bg-paper ring-1 ring-ink/10">
        {[7, 15, 23, 31, 39].map((y, k) => (
          <span key={y} className="absolute left-1.5 h-[3px] rounded-full bg-ink/20" style={{ top: y, width: k % 2 ? "55%" : "75%" }} />
        ))}
        <motion.span
          className="absolute inset-x-0 top-0 h-3 bg-gradient-to-b from-sun/0 via-sun/80 to-sun/0"
          animate={{ y: [-6, 46, -6] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
        />
      </div>
      <div>
        <AnimatePresence mode="wait">
          <motion.p
            key={i}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.25 }}
            className="shimmer-text text-[14.5px] font-semibold"
          >
            {PHASES[i]}…
          </motion.p>
        </AnimatePresence>
        <div className="mt-1.5 flex gap-1">
          {PHASES.map((_, k) => (
            <motion.span key={k} className="h-1 rounded-full" animate={{ width: k <= i ? 22 : 8, backgroundColor: k <= i ? "rgb(31 143 255)" : "rgb(20 17 15 / .12)" }} />
          ))}
        </div>
      </div>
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

      <div className="mt-7 flex max-w-[600px] flex-wrap justify-center gap-2.5">
        {SUGGESTIONS.map(({ t, Icon, c, r }, i) => (
          <motion.button
            key={t}
            onClick={() => onAsk(t)}
            initial={{ opacity: 0, y: 24, scale: 0.8, rotate: r * 3 }}
            animate={{ opacity: 1, y: 0, scale: 1, rotate: r }}
            transition={{ type: "spring", stiffness: 260, damping: 16, delay: 0.7 + i * 0.08 }}
            whileHover={{ rotate: 0, y: -5, scale: 1.06 }}
            whileTap={{ scale: 0.94 }}
            className="flex items-center gap-2 rounded-full py-2 pl-2.5 pr-4 text-[14px] font-semibold"
            style={{ background: `rgb(var(--${c}) / .16)`, boxShadow: `0 0 0 1px rgb(var(--${c}) / .35)` }}
          >
            <span className="grid h-6 w-6 place-items-center rounded-full bg-white/80" style={{ color: `rgb(var(--${c}))` }}>
              <Icon className="h-3.5 w-3.5" strokeWidth={2.4} />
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

const TAB_COLORS = ["sun", "sky", "mint", "pink", "lilac"];

/** The attached PDF: a red page tile + name. Used in the composer and above the first question. */
function PdfTile() {
  return (
    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-b from-[#f2473f] to-[#d12620] shadow-[inset_0_1px_0_rgb(255_255_255/.35),0_8px_14px_-8px_rgba(209,38,32,.8)]">
      <FileText className="h-5 w-5 text-white" strokeWidth={2.2} />
    </span>
  );
}

/** An answer is a page torn from a notebook: ruled lines, a margin, tape, and folder tabs for the cited pages. */
function Answer({ m, onCite, followTyping }) {
    return (
    <motion.article
      initial={{ opacity: 0, y: -34, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 200, damping: 18 }}
      className="relative mt-4"
    >
      {/* cited pages stick out of the top like folder tabs */}
      {m.sources?.length > 0 && (
        <div className="absolute -top-[25px] right-9 z-0 flex items-end gap-1.5">
          {m.sources.map((s, i) => {
            const c = TAB_COLORS[i % TAB_COLORS.length];
            return (
              <motion.button
                key={`${s.filename}-${s.page}`}
                onClick={() => onCite?.(Number(s.page) || 1)}
                title={`${s.filename} — jump to page ${s.page}`}
                initial={{ y: 26, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.3 + i * 0.1, type: "spring", stiffness: 380, damping: 16 }}
                className="flex h-[30px] items-center gap-1 rounded-t-xl px-3.5 pb-2 text-[12.5px] font-bold"
                style={{ background: `rgb(var(--${c}))`, color: c === "sun" || c === "mint" ? "rgb(var(--ink))" : "#fff" }}
              >
                <Bookmark className="h-3 w-3" strokeWidth={2.6} />
                p.{s.page}
              </motion.button>
            );
          })}
        </div>
      )}

      <div className="note-card relative z-10 overflow-hidden rounded-[18px] pb-5 shadow-[0_0_0_1px_rgb(var(--ink)/.08),0_26px_36px_-24px_rgb(var(--ink)/.5)]">
        {/* tape */}
        <span className="absolute -top-1 left-1/2 h-[18px] w-24 -translate-x-1/2 bg-sun/55 shadow-[0_1px_2px_rgb(var(--ink)/.12)]" />
        {/* punch holes + margin line */}
        {[18, 50, 82].map((t) => (
          <span key={t} className="absolute left-3 h-3 w-3 rounded-full bg-bg shadow-[inset_0_1px_2px_rgb(var(--ink)/.25)]" style={{ top: `${t}%` }} />
        ))}
        <span className="absolute inset-y-0 left-[52px] w-px bg-tomato/40" />

        <div className="flex items-center gap-2 pb-[14px] pl-[68px] pr-5 pt-5 text-[11px] font-extrabold uppercase tracking-[.2em] text-faint">
          <Logo size={16} />
          Answer
        </div>
        <div className="note-rules pl-[68px] pr-6">
          {m.fresh ? <Typed text={m.text} onTick={followTyping} /> : <Markdown text={m.text} />}
        </div>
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
      addMessage("Assistant", res.answer, { sources, fresh: true });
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
                  <div className="max-w-[86%] whitespace-pre-wrap break-words rounded-[24px] rounded-br-md bubble-me px-[18px] py-3 text-[15px] leading-relaxed text-white shadow-[0_14px_20px_-14px_rgba(10,123,255,.8)]">
                    {m.text}
                  </div>
                </motion.div>
              );

            if (m.role === "System")
              return m.tone === "error" ? (
                <motion.div key={m.id} {...msgIn} className="rounded-2xl bg-tomato/10 px-4 py-3 text-[14px] font-medium text-tomato">
                  {m.text}
                </motion.div>
              ) : null;

            return <Answer key={m.id} m={m} onCite={onCite} followTyping={followTyping} />;
          })}

          <AnimatePresence>{loading && <Thinking key="thinking" />}</AnimatePresence>
        </div>
      </div>

      {/* composer: a glowing ring lights up while you type */}
      <div className="shrink-0 px-5 pb-4 pt-1">
        <div className="mx-auto max-w-[720px]">
          <div className="group relative rounded-[30px] p-[2px]">
            <span className="glow-ring pointer-events-none absolute inset-0 rounded-[30px] opacity-0 blur-[1px] transition-opacity duration-500 group-focus-within:opacity-100" />
            <div className="relative rounded-[28px] bg-white p-2 shadow-[0_0_0_1px_rgb(var(--ink)/.08),0_24px_40px_-22px_rgb(var(--ink)/.4)]">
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
                className="bubble-me grid h-11 w-11 shrink-0 place-items-center rounded-full text-white shadow-[0_10px_18px_-8px_rgba(10,123,255,.8)]"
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
        </div>
      </div>
    </div>
  );
}
