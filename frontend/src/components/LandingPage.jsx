import React, { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import Header from "./Header";
import PdfUpload from "./PdfUpload";
import DraggableResumePdf from "./DraggableResumePdf";
import MorphingChatWord from "./MorphingChatWord";
import FlowStream from "./FlowStream";
import BentoGrid from "./BentoGrid";
import Footer from "./Footer";
import { DropOverlay, Toast } from "./Overlays";
import { ease } from "./ui";
import config from "../config";

const blurWord = {
  hidden: { opacity: 0, y: 12, scale: 0.95, filter: "blur(14px)" },
  show: (delay) => ({
    opacity: 1,
    y: 0,
    scale: 1,
    filter: "blur(0px)",
    transition: { duration: 0.76, ease, delay },
  }),
};

/** Returns an error message, or null when the file is fine. */
function validate(f) {
  const isPdf = f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf");
  if (!isPdf) return "That doesn't look like a PDF. Try another file.";
  if (f.size > config.MAX_FILE_SIZE)
    return `That file is ${(f.size / 1024 / 1024).toFixed(1)} MB. The limit is ${config.MAX_FILE_SIZE / 1024 / 1024} MB.`;
  return null;
}

const LandingPage = ({ onFile, error, onError, onClearError }) => {
  const input = useRef(null);
  const dropZoneRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [resumeHover, setResumeHover] = useState(false);
  const depth = useRef(0);

  // used by the nav button and by dropping a file anywhere: go straight to chatting
  const accept = useCallback(
    (f) => {
      if (!f) return;
      const err = validate(f);
      if (err) return onError(err);
      onClearError();
      onFile(f);
    },
    [onFile, onError, onClearError]
  );

  // page-wide drag & drop
  useEffect(() => {
    const hasFiles = (e) => e.dataTransfer?.types?.includes("Files");
    const enter = (e) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      depth.current += 1;
      setDragging(true);
    };
    const leave = (e) => {
      if (!hasFiles(e)) return;
      depth.current -= 1;
      if (depth.current <= 0) {
        depth.current = 0;
        setDragging(false);
      }
    };
    const over = (e) => hasFiles(e) && e.preventDefault();
    const drop = (e) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      depth.current = 0;
      setDragging(false);
      accept(e.dataTransfer.files?.[0]);
    };
    window.addEventListener("dragenter", enter);
    window.addEventListener("dragleave", leave);
    window.addEventListener("dragover", over);
    window.addEventListener("drop", drop);
    return () => {
      window.removeEventListener("dragenter", enter);
      window.removeEventListener("dragleave", leave);
      window.removeEventListener("dragover", over);
      window.removeEventListener("drop", drop);
    };
  }, [accept]);

  const pick = () => input.current?.click();

  return (
    <div id="top" className="relative min-h-screen overflow-x-clip">
      <input
        ref={input}
        type="file"
        accept="application/pdf,.pdf"
        className="hidden"
        onChange={(e) => {
          accept(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <Header isLandingPage onPick={pick} />

      {/* the whole page recedes while a file is held over it */}
      <div
        className="transition-[transform,filter,opacity] duration-500 ease-out"
        style={dragging ? { transformOrigin: "50% 30%", transform: "scale(0.985)", filter: "blur(6px)", opacity: 0.7 } : undefined}
      >
        <section className="relative px-5 pb-8 pt-[132px] text-center sm:px-8 sm:pt-[156px]">
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1.1, ease }}
            className="pointer-events-none absolute inset-x-0 top-0 h-[760px]"
          >
            <div className="dot-bg" />
          </motion.div>

          <div className="relative mx-auto max-w-[860px]">
            <h1 className="display relative z-20 text-[clamp(38px,13vw,52px)] min-[480px]:text-[clamp(52px,8.6vw,108px)]">
              <span className="block">
                <span className="relative inline-flex items-center justify-center">
                  <MorphingChatWord />
                  <span>&nbsp;</span>
                  <motion.span custom={0.14} variants={blurWord} initial="hidden" animate="show" className="inline-block">
                    with
                  </motion.span>
                  <span>&nbsp;</span>
                  <motion.span custom={0.24} variants={blurWord} initial="hidden" animate="show" className="inline-block">
                    your
                  </motion.span>
                </span>
              </span>

              <span className="block">
                <span className="relative inline-flex items-center justify-center">
                  <motion.span custom={0.34} variants={blurWord} initial="hidden" animate="show" className="inline-block">
                    PDFs
                  </motion.span>
                  <DraggableResumePdf
                    dropZoneRef={dropZoneRef}
                    onHoverDropZone={setResumeHover}
                    onDropResume={accept}
                    onError={onError}
                  />
                </span>
              </span>
            </h1>

            <motion.p
              initial={{ opacity: 0, y: 12, filter: "blur(8px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{ duration: 0.8, ease, delay: 0.48 }}
              className="mx-auto mt-7 max-w-[470px] text-[15.5px] sm:mt-9 sm:text-[18px] leading-[1.45] text-dim"
            >
              Drop in a PDF and chat with it. Every answer points back to the{" "}
              <span className="relative inline-block font-medium text-ink">
                <motion.span
                  aria-hidden="true"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 0.55, ease, delay: 0.82 }}
                  style={{ originX: 0 }}
                  className="pointer-events-none absolute -inset-x-1 bottom-[0.08em] h-[0.42em] rounded-[3px] bg-sun/55"
                />
                <span className="relative z-10">exact page</span>
              </span>{" "}
              it came from.
            </motion.p>

            <div className="relative mt-11">
              <FlowStream />
              <motion.div
                initial={{ opacity: 0, y: 28, scale: 0.94, filter: "blur(10px)" }}
                animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
                transition={{ duration: 0.9, ease, delay: 0.52 }}
                className="relative z-10"
              >
                <PdfUpload validate={validate} onStart={accept} zoneRef={dropZoneRef} externalHover={resumeHover} />
              </motion.div>
              <motion.p
                initial={{ opacity: 0, y: 8, filter: "blur(4px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                transition={{ duration: 0.7, ease, delay: 0.86 }}
                className="mt-5 text-[13.5px] text-faint"
              >
                No sign-up · PDFs up to 10 MB · or drop a file anywhere on this page
              </motion.p>
            </div>
          </div>
        </section>

        <BentoGrid onPick={pick} />
        <Footer onPick={pick} />
      </div>

      <DropOverlay show={dragging} />
      <Toast message={error} onClose={onClearError} />
    </div>
  );
};

export default LandingPage;
