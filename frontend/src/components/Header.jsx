import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeftRight, Columns2, FilePlus2, MessageCircle, Trash2, Upload } from "lucide-react";
import { Logo, AUTHOR, ease, formatBytes, scrollToHash } from "./ui";

const smoothTo = (hash) => (e) => {
  e.preventDefault();
  scrollToHash(hash);
};

const DOCK_W = 90; // docked capsule: 28 logo + 4 + 8 gap + 38 button + 12 padding
const linksContainer = {
  hidden: {},
  show: { transition: { delayChildren: 0.78, staggerChildren: 0.07 } },
  exit: { transition: { staggerChildren: 0.04, staggerDirection: -1 } },
};
const linkItem = {
  hidden: { opacity: 0, y: 14, scale: 0.85, filter: "blur(6px)" },
  show: { opacity: 1, y: 0, scale: 1, filter: "blur(0px)", transition: { type: "spring", stiffness: 380, damping: 20 } },
  exit: { opacity: 0, y: -12, scale: 0.85, filter: "blur(6px)", transition: { duration: 0.16, ease } },
};

/** Landing: full bar at top; on mobile lifts into a white pill; on desktop morphs into a bottom upload capsule that parks above the footer. */
function LandingNav({ onPick }) {
  const [scrolled, setScrolled] = useState(false);
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia("(min-width: 640px)").matches : false
  );
  const [hovered, setHovered] = useState(false);
  const headerRef = useRef(null);
  const btnRef = useRef(null);
  const [btnAuto, setBtnAuto] = useState(true); // once fully extended, let the button size itself so the label can never clip
  const fullBtnW = useRef(132); // natural width of the full Upload button, measured once at mount

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 640px)");
    const onChange = (e) => setIsDesktop(e.matches);
    setIsDesktop(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const compact = isDesktop && scrolled;

  // Once the capsule has settled in the dock, hover uses the stretchy layout spring.
  // During the nav<->dock morph it stays position-only so text never distorts.
  const [settled, setSettled] = useState(false);
  const stretchy = compact && settled;

  // Coming back from the dock, the button stays an icon while the bar opens, then extends to the full button.
  const [expanded, setExpanded] = useState(true);
  useEffect(() => {
    if (compact) {
      setExpanded(false);
      return;
    }
    const t = setTimeout(() => setExpanded(true), 420);
    return () => clearTimeout(t);
  }, [compact]);
  const iconOnly = (compact || !expanded) && !hovered;
  useEffect(() => {
    if (btnRef.current && !iconOnly) fullBtnW.current = Math.round(btnRef.current.getBoundingClientRect().width) || fullBtnW.current;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!compact) {
      setSettled(false);
      return;
    }
    const t = setTimeout(() => setSettled(true), 800);
    return () => clearTimeout(t);
  }, [compact]);

  useEffect(() => {
    let raf = 0;
    let footer = null;
    const run = () => {
      raf = 0;
      const isScrolled = window.scrollY > 20;
      setScrolled(isScrolled);

      const el = headerRef.current;
      if (!el) return;
      if (isDesktop && isScrolled) {
        footer = footer || document.querySelector("footer");
        const lift = footer ? Math.max(0, window.innerHeight - footer.getBoundingClientRect().top) : 0;
        el.style.translate = `0 ${-lift}px`;
      } else {
        el.style.translate = "";
      }
    };
    // at most one layout read per frame, however many scroll events fire
    const sync = () => {
      if (!raf) raf = requestAnimationFrame(run);
    };
    run();
    window.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync, { passive: true });
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", sync);
      window.removeEventListener("resize", sync);
    };
  }, [isDesktop]);

  const showUploadLabel = !iconOnly;
  const showWordmark = !compact && expanded;

  return (
    <motion.header
      ref={headerRef}
      initial={{ y: -24, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.9, ease }}
      className={`pointer-events-none fixed inset-x-0 z-40 flex justify-center px-4 ${
        compact ? "bottom-0 pb-5" : "top-0 pt-3"
      }`}
    >
      <motion.nav
        layout={stretchy ? true : "position"}
        initial={false}
        animate={{ width: compact ? (stretchy ? "auto" : DOCK_W) : "100%" }}
        transition={{
          layout: { type: "spring", stiffness: 260, damping: 28, mass: 0.9 },
          width: { type: "spring", stiffness: 260, damping: 30, mass: 0.9 },
        }}
        className={`pointer-events-auto relative isolate flex items-center justify-between ${
          compact ? "max-w-[1180px] gap-2 p-1.5" : scrolled ? "w-full max-w-[820px] py-2 pl-5 pr-2" : "w-full max-w-[1180px] py-2 pl-5 pr-2"
        }`}
      >
        {/* Skin lives on its own layer so the pill radius is never touched by layout projection. */}
        <span
          aria-hidden
          className={`pointer-events-none absolute inset-0 -z-10 rounded-full transition-[background-color,box-shadow,backdrop-filter] duration-500 ${
            compact
              ? "bg-white/90 shadow-[0_0_0_1px_rgb(var(--ink)/.08),0_20px_44px_-16px_rgb(var(--ink)/.35)] backdrop-blur-md"
              : scrolled
                ? "bg-white/90 shadow-[0_0_0_1px_rgb(var(--ink)/.06),0_20px_40px_-20px_rgb(var(--ink)/.3)] backdrop-blur-md"
                : "bg-transparent"
          }`}
        />
        <motion.a
          href="#top"
          aria-label="PDFChat home"
          onClick={smoothTo("#top")}
          className={`inline-flex items-center transition-transform duration-300 ${compact ? "pl-1 hover:scale-105" : ""}`}
        >
          <Logo size={compact ? 28 : 26} />
          <span
            aria-hidden={!showWordmark}
            className={`grid transition-[grid-template-columns,opacity,filter] duration-[550ms] ease-[cubic-bezier(.22,1,.36,1)] ${
              showWordmark ? "grid-cols-[1fr] opacity-100 blur-0" : "pointer-events-none grid-cols-[0fr] opacity-0 blur-[6px]"
            }`}
          >
            <span className="min-w-0 overflow-hidden">
              <span
                className={`display block whitespace-nowrap pl-2 text-[20px] transition-[letter-spacing] duration-[700ms] ease-[cubic-bezier(.22,1,.36,1)] ${
                  showWordmark ? "tracking-[-0.045em]" : "tracking-[0.3em]"
                }`}
              >
                PDFChat
              </span>
            </span>
          </span>
        </motion.a>

        <AnimatePresence initial={false} mode="popLayout">
          {!compact && expanded && (
            <motion.div
              key="links"
              variants={linksContainer}
              initial="hidden"
              animate="show"
              exit="exit"
              className="hidden items-center gap-1 whitespace-nowrap text-[14px] font-medium text-dim sm:flex"
            >
              {[
                ["Features", "#features"],
                ["How it works", "#how"],
                ["Maker", AUTHOR.url],
              ].map(([l, h]) => (
                <motion.a
                  key={l}
                  variants={linkItem}
                  href={h}
                  target={h.startsWith("http") ? "_blank" : undefined}
                  rel="noopener noreferrer"
                  onClick={h.startsWith("#") ? smoothTo(h) : undefined}
                  className="rounded-full px-3.5 py-1.5 transition-colors hover:bg-ink/[.06] hover:text-ink"
                >
                  {l}
                </motion.a>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        <motion.button
          ref={btnRef}
          layout={stretchy ? "position" : false}
          onClick={onPick}
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          aria-label="Upload PDF"
          title="Upload PDF"
          initial={false}
          style={
            stretchy
              ? undefined
              : { transition: "background 0.25s, transform 0.4s var(--spring), box-shadow 0.3s, padding 0.5s cubic-bezier(.22,1,.36,1)" }
          }
          animate={{
            width: iconOnly ? 38 : stretchy || btnAuto ? "auto" : fullBtnW.current,
          }}
          onAnimationComplete={() => {
            if (stretchy) return; // docked hover is left entirely alone
            if (iconOnly) {
              setBtnAuto(false);
              return;
            }
            const el = btnRef.current;
            if (el) fullBtnW.current = Math.max(el.scrollWidth, Math.round(el.getBoundingClientRect().width));
            setBtnAuto(true);
          }}
          transition={
            stretchy
              ? { type: "spring", stiffness: 380, damping: 32 }
              : { type: "spring", stiffness: 320, damping: 40, mass: 0.9 } // bar-like speed, but no undershoot below the 38px icon, so the button shrinks in step with it
          }
          className={`btn btn-ink group shrink-0 overflow-hidden ${stretchy ? "" : "!gap-0"} ${iconOnly ? (stretchy ? "!w-[38px] !px-0" : "!px-0") : ""}`}
        >
          <Upload
            className={`h-3.5 w-3.5 shrink-0 transition-transform duration-300 ${compact ? "group-hover:-translate-y-0.5" : ""}`}
            strokeWidth={2.4}
          />
          <AnimatePresence initial={false}>
            {showUploadLabel && (
              <motion.span
                key="upload-label"
                initial={stretchy ? { opacity: 0, width: 0 } : { opacity: 0, width: 0, y: 14, scale: 0.85, filter: "blur(6px)" }}
                animate={
                  stretchy
                    ? { opacity: 1, width: "auto" }
                    : // same blur-spring as the nav links, arriving as the last item after "Maker"
                      {
                        opacity: 1,
                        width: "auto",
                        y: 0,
                        scale: 1,
                        filter: "blur(0px)",
                        transition: { width: { duration: 0.3, ease }, default: { type: "spring", stiffness: 380, damping: 20, delay: 0.5 } },
                      }
                }
                exit={
                  stretchy
                    ? { opacity: 0, width: 0 }
                    : { opacity: 0, width: 0, y: -12, scale: 0.85, filter: "blur(6px)", transition: { width: { duration: 0.22, ease }, default: { duration: 0.14, ease } } }
                }
                transition={{ duration: 0.22, ease }}
                className={`overflow-hidden whitespace-nowrap ${stretchy ? "" : "shrink-0"}`}
              >
                <span className={stretchy ? "block" : "block pl-2"}>Upload PDF</span>
              </motion.span>
            )}
          </AnimatePresence>
        </motion.button>
      </motion.nav>
    </motion.header>
  );
}

function LayoutSwitch({ layout, onLayout }) {
  return (
    <div className="relative hidden rounded-full bg-ink/[.06] p-1 sm:flex" role="group" aria-label="Layout">
      {[
        ["split", Columns2, "Split"],
        ["focus", MessageCircle, "Focus"],
      ].map(([id, Icon, label]) => (
        <button
          key={id}
          onClick={() => onLayout(id)}
          title={id === "split" ? "Side by side" : "Just chat"}
          aria-pressed={layout === id}
          className={`relative flex h-8 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold transition-colors ${layout === id ? "text-ink" : "text-faint hover:text-ink"}`}
        >
          {layout === id && (
            <motion.span
              layoutId="layout-pill"
              transition={{ type: "spring", stiffness: 420, damping: 32 }}
              className="absolute inset-0 rounded-full bg-white shadow-[0_1px_3px_rgb(var(--ink)/.2)]"
            />
          )}
          <Icon className="relative h-4 w-4" strokeWidth={2.2} />
          <span className="relative hidden md:inline">{label}</span>
        </button>
      ))}
    </div>
  );
}

/** Chat: a floating pill, same family as the landing nav. */
function ChatBar({ uploadedFile, onUploadNewPdf, onClearDocuments, layout, onLayout, onFileClick, onFlip }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 3200);
    return () => clearTimeout(t);
  }, [armed]);

  const Chip = onFileClick ? "button" : "div";

  return (
    <motion.header
      initial={{ y: -30, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ type: "spring", stiffness: 220, damping: 22 }}
      className="relative z-40 shrink-0 px-3 pt-3 sm:px-4"
    >
      <div className="mx-auto flex h-[56px] max-w-[1180px] items-center justify-between gap-3 rounded-full bg-white/90 py-2 pl-3 pr-2 shadow-[0_0_0_1px_rgb(var(--ink)/.06),0_20px_40px_-24px_rgb(var(--ink)/.35)] backdrop-blur-md">
        <div className="flex min-w-0 items-center gap-3">
          <button onClick={onUploadNewPdf} aria-label="Back to start" className="shrink-0 transition-transform duration-500 hover:rotate-[-8deg] hover:scale-110">
            <Logo size={32} />
          </button>
          <Chip
            onClick={onFileClick}
            title={uploadedFile?.name ? (onFileClick ? `Open ${uploadedFile.name}` : uploadedFile.name) : undefined}
            className={`flex min-w-0 max-w-full items-center gap-2 rounded-full bg-ink/[.05] py-1.5 pl-3 pr-3.5 sm:max-w-[340px] md:max-w-[420px] ${onFileClick ? "cursor-pointer transition-colors hover:bg-ink/[.1]" : ""}`}
          >
            <span className="min-w-0 truncate text-[13.5px] font-semibold">{uploadedFile?.name || "document.pdf"}</span>
            {uploadedFile && <span className="tnum hidden shrink-0 whitespace-nowrap text-[11.5px] text-faint sm:inline">{formatBytes(uploadedFile.size)}</span>}
          </Chip>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {onLayout && <LayoutSwitch layout={layout} onLayout={onLayout} />}
          {onFlip && (
            <button onClick={onFlip} className="btn hidden !px-3 lg:inline-flex" title="Swap sides" aria-label="Swap chat and PDF sides">
              <ArrowLeftRight className="h-4 w-4" />
            </button>
          )}
          <button onClick={onUploadNewPdf} className="btn">
            <FilePlus2 className="h-4 w-4" />
            <span className="hidden sm:inline">New PDF</span>
          </button>
          <button
            onClick={() => {
              if (armed) {
                setArmed(false);
                onClearDocuments();
              } else setArmed(true);
            }}
            className={`btn btn-danger ${armed ? "armed" : ""}`}
          >
            <Trash2 className="h-4 w-4" />
            <span className="hidden sm:inline">{armed ? "Click to confirm" : "Clear index"}</span>
          </button>
        </div>
      </div>
    </motion.header>
  );
}

export default function Header({ isLandingPage = true, ...props }) {
  return isLandingPage ? <LandingNav {...props} /> : <ChatBar {...props} />;
}
