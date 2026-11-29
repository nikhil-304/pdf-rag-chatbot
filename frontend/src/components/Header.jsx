import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeftRight, Columns2, FilePlus2, MessageCircle, Trash2, Upload } from "lucide-react";
import { Wordmark, Logo, AUTHOR, ease, formatBytes, scrollToHash } from "./ui";

const smoothTo = (hash) => (e) => {
  e.preventDefault();
  scrollToHash(hash);
};

/** Landing: pill nav that lifts off the page once you scroll. */
function LandingNav({ onPick }) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 20);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  return (
    <motion.header
      initial={{ y: -24, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.9, ease }}
      className="fixed inset-x-0 top-0 z-40 flex justify-center px-4 pt-3"
    >
      <nav
        className={`flex w-full items-center justify-between rounded-full py-2 pl-5 pr-2 transition-all duration-700 ease-out ${
          scrolled
            ? "max-w-[820px] bg-white/90 shadow-[0_0_0_1px_rgb(var(--ink)/.06),0_20px_40px_-20px_rgb(var(--ink)/.3)] backdrop-blur-md"
            : "max-w-[1180px] bg-transparent"
        }`}
      >
        <a href="#top" aria-label="PDFChat home" onClick={smoothTo("#top")}>
          <Wordmark />
        </a>
        <div className="hidden items-center gap-1 text-[14px] font-medium text-dim sm:flex">
          {[
            ["Features", "#features"],
            ["How it works", "#how"],
            ["Maker", AUTHOR.url],
          ].map(([l, h]) => (
            <a
              key={l}
              href={h}
              target={h.startsWith("http") ? "_blank" : undefined}
              rel="noopener noreferrer"
              onClick={h.startsWith("#") ? smoothTo(h) : undefined}
              className="rounded-full px-3.5 py-1.5 transition-colors hover:bg-ink/[.06] hover:text-ink"
            >
              {l}
            </a>
          ))}
        </div>
        <button onClick={onPick} className="btn btn-ink">
          <Upload className="h-3.5 w-3.5" strokeWidth={2.4} />
          Upload PDF
        </button>
      </nav>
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
