import React, { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Download, ExternalLink, FileText, X } from "lucide-react";
import * as pdfjsLib from "pdfjs-dist";

let workerReady = false;
function ensurePdfWorker() {
  if (workerReady || typeof window === "undefined") return;
  workerReady = true;
  pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
    "pdfjs-dist/build/pdf.worker.min.mjs",
    import.meta.url
  ).toString();
}

const MOBILE_QUERY = "(max-width: 767px), (pointer: coarse)";

function useMobilePdfMode() {
  const [mobile, setMobile] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia(MOBILE_QUERY).matches : false
  );

  useEffect(() => {
    const mq = window.matchMedia(MOBILE_QUERY);
    const onChange = () => setMobile(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  return mobile;
}

function PdfPageCanvas({ pdfDoc, pageNumber, containerWidth }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!pdfDoc || !containerWidth || !canvasRef.current) return;
    let cancelled = false;
    let renderTask = null;

    (async () => {
      try {
        const pdfPage = await pdfDoc.getPage(pageNumber);
        if (cancelled) return;
        const baseViewport = pdfPage.getViewport({ scale: 1 });
        const scale = containerWidth / baseViewport.width;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const viewport = pdfPage.getViewport({ scale: scale * dpr });

        const canvas = canvasRef.current;
        if (!canvas) return;
        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        canvas.style.width = `${Math.floor(containerWidth)}px`;
        canvas.style.height = `${Math.floor(baseViewport.height * scale)}px`;

        const ctx = canvas.getContext("2d");
        renderTask = pdfPage.render({ canvasContext: ctx, viewport });
        await renderTask.promise;
      } catch (err) {
        if (err?.name !== "RenderingCancelledException" && !cancelled) {
          console.error("PDF page render error:", err);
        }
      }
    })();

    return () => {
      cancelled = true;
      try {
        renderTask?.cancel();
      } catch {
        /* ignore cancel during unmount */
      }
    };
  }, [pdfDoc, pageNumber, containerWidth]);

  return <canvas ref={canvasRef} className="block w-full bg-white" />;
}

function MobilePdfCanvas({ pdfUrl, page }) {
  const scrollRef = useRef(null);
  const pageRefs = useRef([]);
  const [pdfDoc, setPdfDoc] = useState(null);
  const [numPages, setNumPages] = useState(0);
  const [width, setWidth] = useState(0);
  const [error, setError] = useState(false);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const update = () => setWidth(Math.max(200, el.clientWidth - 24));
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    let cancelled = false;
    let loadingTask = null;
    let loadedDoc = null;
    setPdfDoc(null);
    setNumPages(0);
    setError(false);

    (async () => {
      try {
        ensurePdfWorker();
        const res = await fetch(pdfUrl);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = new Uint8Array(await res.arrayBuffer());
        if (cancelled) return;

        loadingTask = pdfjsLib.getDocument({ data });
        const doc = await loadingTask.promise;
        if (cancelled) {
          doc.destroy();
          return;
        }
        loadedDoc = doc;
        setPdfDoc(doc);
        setNumPages(doc.numPages);
      } catch (err) {
        console.error("Mobile PDF preview error:", err);
        if (!cancelled) setError(true);
      }
    })();

    return () => {
      cancelled = true;
      try {
        if (loadedDoc) {
          loadedDoc.destroy()?.catch?.(() => {});
        } else if (loadingTask) {
          loadingTask.destroy()?.catch?.(() => {});
        }
      } catch {
        /* ignore cleanup errors during unmount */
      }
    };
  }, [pdfUrl]);

  useEffect(() => {
    if (!numPages || !page) return;
    const target = pageRefs.current[Math.max(0, Math.min(page - 1, numPages - 1))];
    target?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [page, numPages]);

  if (error) {
    return (
      <div className="grid min-h-0 flex-1 place-items-center bg-paper p-6 text-center text-dim">
        <div>
          <p className="text-[14px]">Couldn't preview this PDF inline.</p>
          <button
            type="button"
            onClick={() => window.open(pdfUrl, "_blank")}
            className="mt-3 rounded-full bg-ink px-4 py-2 text-[13px] font-medium text-white"
          >
            Open PDF
          </button>
        </div>
      </div>
    );
  }

  return (
    <div ref={scrollRef} className="thin-scroll min-h-0 flex-1 overflow-y-auto bg-paper p-3">
      {!pdfDoc ? (
        <div className="grid h-full min-h-[240px] place-items-center text-[13.5px] text-dim">
          Loading PDF…
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3">
          {Array.from({ length: numPages }, (_, i) => {
            const p = i + 1;
            return (
              <div
                key={p}
                ref={(el) => (pageRefs.current[i] = el)}
                className="w-full overflow-hidden rounded-xl bg-white shadow-[0_1px_4px_rgb(var(--ink)/.08)]"
              >
                <PdfPageCanvas pdfDoc={pdfDoc} pageNumber={p} containerWidth={width} />
                {numPages > 1 && (
                  <div className="border-t border-ink/[.05] px-3 py-1 text-right text-[11px] font-medium text-faint">
                    Page {p} of {numPages}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

const HybridPdfViewer = ({ pdfUrl, fileName, page = 1, onClose }) => {
  const isMobile = useMobilePdfMode();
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
      {isMobile ? (
        <MobilePdfCanvas pdfUrl={pdfUrl} page={page} />
      ) : (
        <iframe
          key={page}
          title={fileName || "PDF"}
          src={`${pdfUrl}#page=${page}&view=FitH&toolbar=0&navpanes=0`}
          className="min-h-0 w-full flex-1 border-0 bg-paper"
        />
      )}
    </div>
  );
};

export default HybridPdfViewer;
