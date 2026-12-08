import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Download, ExternalLink, FileText, X } from "lucide-react";

const HybridPdfViewer = ({ pdfUrl, fileName, page = 1, onClose }) => {
  if (!pdfUrl) {
    return (
      <div className="grid h-full w-full place-items-center rounded-[26px] bg-paper text-dim">
        <div className="text-center">
          <FileText className="mx-auto mb-3 h-6 w-6" strokeWidth={1.6} />
          <p className="text-[14px]">No document loaded</p>
        </div>
      </div>
    );
  }

  const download = () => {
    const a = document.createElement("a");
    a.href = pdfUrl;
    a.download = fileName || "document.pdf";
    a.click();
  };

  return (
    <div className="flex h-full w-full flex-col overflow-hidden rounded-[26px] bg-white shadow-[0_0_0_1px_rgb(var(--ink)/.09),0_30px_60px_-30px_rgb(var(--ink)/.3)]">
      <div className="flex h-11 shrink-0 items-center justify-between gap-2 border-b border-ink/[.06] px-4">
        <div className="flex min-w-0 items-center gap-2">
          <FileText className="h-4 w-4 shrink-0 text-tomato" />
          <span title={fileName || "document.pdf"} className="min-w-0 truncate text-[13px] font-medium">{fileName || "document.pdf"}</span>
          <AnimatePresence mode="wait">
            {page > 1 && (
              <motion.span
                key={page}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                transition={{ type: "spring", stiffness: 500, damping: 26 }}
                className="tnum shrink-0 whitespace-nowrap rounded-md bg-sky/12 px-2 py-0.5 text-[11.5px] font-semibold text-sky"
              >
                Page {page}
              </motion.span>
            )}
          </AnimatePresence>
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          {[
            [() => window.open(pdfUrl, "_blank"), ExternalLink, "Open in new tab"],
            [download, Download, "Download"],
          ].map(([fn, Icon, label]) => (
            <button
              key={label}
              onClick={fn}
              title={label}
              aria-label={label}
              className="grid h-8 w-8 place-items-center rounded-lg text-dim transition-colors hover:bg-ink/[.06] hover:text-ink"
            >
              <Icon className="h-4 w-4" />
            </button>
          ))}
          {onClose && (
            <button
              onClick={onClose}
              title="Close"
              aria-label="Close document"
              className="ml-1 grid h-8 w-8 place-items-center rounded-full bg-ink/[.06] text-ink transition-colors hover:bg-ink/[.12]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
      <iframe
        key={page}
        title={fileName || "PDF"}
        src={`${pdfUrl}#page=${page}&view=FitH&toolbar=0&navpanes=0`}
        className="min-h-0 w-full flex-1 border-0 bg-paper"
      />
    </div>
  );
};

export default HybridPdfViewer;
