import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import Header from "./Header";
import ChatBox from "./ChatBox";
import HybridPdfViewer from "./HybridPdfViewer";
import LayoutPicker from "./LayoutPicker";
import { ease, spring } from "./ui";

const ChatInterface = ({ messages, addMessage, chatEnabled, uploadedFile, pdfUrl, onUploadNewPdf, onClearDocuments, layout, onLayout }) => {
  const mode = layout || "split"; // "split" | "focus" (until the user picks, split shows behind the picker)
  const focus = mode === "focus";
  const [split, setSplit] = useState(52); // chat width, %
  const [dragging, setDragging] = useState(false);
  const [tab, setTab] = useState("chat"); // small screens, split mode only
  const [drawer, setDrawer] = useState(false); // focus mode: PDF drawer
  const [page, setPage] = useState(1);
  // PDF on the left instead of the right (remembered)
  const [flip, setFlip] = useState(() => {
    try { return localStorage.getItem("pdfchat.flip") === "1"; } catch { return false; }
  });
  const toggleFlip = () =>
    setFlip((f) => {
      try { localStorage.setItem("pdfchat.flip", f ? "0" : "1"); } catch {}
      return !f;
    });
  const wrap = useRef(null);

  const onMove = (e) => {
    if (!dragging) return;
    const r = wrap.current.getBoundingClientRect();
    const x = flip ? r.right - e.clientX : e.clientX - r.left;
    setSplit(Math.min(68, Math.max(30, (x / r.width) * 100)));
  };

  const cite = (p) => {
    setPage(p);
    if (focus) setDrawer(true);
    else setTab("doc");
  };

  // Esc closes the drawer
  useEffect(() => {
    if (!drawer) return;
    const on = (e) => e.key === "Escape" && setDrawer(false);
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [drawer]);

  useEffect(() => {
    if (!focus) setDrawer(false);
  }, [focus]);

  return (
    <div className="desk flex h-screen flex-col">
      <Header
        onFileClick={focus ? () => setDrawer(true) : undefined}
        isLandingPage={false}
        uploadedFile={uploadedFile}
        onUploadNewPdf={onUploadNewPdf}
        onClearDocuments={onClearDocuments}
        layout={mode}
        onLayout={onLayout}
        onFlip={focus ? undefined : toggleFlip}
      />

      {!focus && (
        <div className="flex shrink-0 gap-1 p-2 lg:hidden">
          {[["chat", "Chat"], ["doc", "Document"]].map(([k, label]) => (
            <button
              key={k}
              onClick={() => setTab(k)}
              className={`flex-1 rounded-lg py-2 text-[14px] font-medium transition-colors ${tab === k ? "bg-ink text-white" : "bg-ink/[.05] text-dim"}`}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      <div ref={wrap} className={`relative flex min-h-0 flex-1 ${flip ? "flex-row-reverse" : ""}`} onPointerMove={onMove}>
        <motion.section
          layout="position"
          initial={{ opacity: 0, x: flip ? 24 : -24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.95, ease, delay: 0.05 }}
          className={`min-w-0 flex-col ${focus ? "flex w-full" : `lg:flex ${tab === "chat" ? "flex" : "hidden"} w-full lg:w-[var(--split)]`} ${
            dragging ? "" : "lg:transition-[width] lg:duration-500 lg:ease-out"
          }`}
          style={{ "--split": `${split}%` }}
        >
          <ChatBox
            enabled={chatEnabled}
            messages={messages}
            addMessage={addMessage}
            onCite={cite}
            attachment={focus && uploadedFile ? { file: uploadedFile, onOpen: () => setDrawer(true) } : null}
          />

        </motion.section>

        {!focus && (
          <>
            <motion.div
              layout="position"
              role="separator"
              aria-orientation="vertical"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                setDragging(true);
              }}
              onPointerUp={() => setDragging(false)}
              onDoubleClick={() => setSplit(52)}
              className="group relative hidden w-4 shrink-0 cursor-col-resize lg:block"
            >
              <span
                className={`absolute inset-y-6 left-1/2 w-[3px] -translate-x-1/2 rounded-full transition-all duration-300 ${
                  dragging ? "bg-accent" : "bg-ink/[.08] group-hover:bg-ink/25"
                }`}
              />
            </motion.div>

            <motion.section
              layout="position"
              initial={{ opacity: 0, x: flip ? -24 : 24 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.95, ease, delay: 0.12 }}
              className={`min-w-0 flex-1 p-3 lg:flex ${flip ? "lg:pr-0" : "lg:pl-0"} ${tab === "doc" ? "flex" : "hidden"} ${dragging ? "pointer-events-none" : ""}`}
            >
              <HybridPdfViewer pdfUrl={pdfUrl} fileName={uploadedFile?.name} page={page} />
            </motion.section>
          </>
        )}

        {/* focus mode: the PDF slides in from the right */}
        <AnimatePresence>
          {focus && drawer && (
            <>
              <motion.div
                key="scrim"
                className="absolute inset-0 z-20 bg-ink/20"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setDrawer(false)}
              />
              <motion.aside
                key="drawer"
                className="absolute inset-y-0 right-0 z-30 w-[min(620px,100%)] p-3"
                initial={{ x: "105%" }}
                animate={{ x: 0 }}
                exit={{ x: "105%" }}
                transition={spring}
              >
                <button
                  onClick={() => setDrawer(false)}
                  aria-label="Close document"
                  className="absolute right-6 top-[18px] z-10 grid h-7 w-7 place-items-center rounded-full bg-ink/[.06] hover:bg-ink/[.12]"
                >
                  <X className="h-4 w-4" />
                </button>
                <HybridPdfViewer pdfUrl={pdfUrl} fileName={uploadedFile?.name} page={page} />
              </motion.aside>
            </>
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence>{!layout && <LayoutPicker key="picker" onPick={onLayout} />}</AnimatePresence>
    </div>
  );
};

export default ChatInterface;
