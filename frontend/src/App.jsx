import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import LandingPage from "./components/LandingPage";
// the chat view (and pdf.js with it) is only needed after an upload: keep it out of the landing bundle
const loadChat = () => import("./components/ChatInterface");
const ChatInterface = lazy(loadChat);
import { IngestOverlay } from "./components/Overlays";
import { clearDocuments, uploadPdf } from "./api";
import { ease } from "./components/ui";

let nextId = 1;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function App() {
  const [phase, setPhase] = useState("landing"); // landing | ingesting | chat
  const [messages, setMessages] = useState([]);
  const [uploadedFile, setUploadedFile] = useState(null);
  const [pdfUrl, setPdfUrl] = useState(null);
  const [error, setError] = useState("");
  const urlRef = useRef(null);
  // focus is the default for everyone; whatever the user picks from the top bar is remembered
  const [layout, setLayoutState] = useState(() => {
    try {
      const v = localStorage.getItem("pdfchat.layout");
      return v === "split" || v === "focus" ? v : "focus";
    } catch {
      return "focus";
    }
  });
  const setLayout = (v) => {
    setLayoutState(v);
    try {
      localStorage.setItem("pdfchat.layout", v);
    } catch {}
  };

  // `extra` carries optional fields: sources, tone ("error"), fresh (animate in)
  const addMessage = (role, text, extra = {}) => {
    setMessages((prev) => [...prev, { id: nextId++, role, text, ...extra }]);
  };

  const revokeUrl = () => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = null;
  };
  useEffect(() => revokeUrl, []);

  const reset = () => {
    revokeUrl();
    setMessages([]);
    setUploadedFile(null);
    setPdfUrl(null);
    setPhase("landing");
  };

  const startUpload = useCallback(async (file) => {
    setUploadedFile(file);
    setPhase("ingesting");
    loadChat(); // warm the chunk while the ingest screen plays
    try {
      // hold the ingest screen for a beat so it never flashes on fast uploads
      const [res] = await Promise.all([uploadPdf(file, true), sleep(3000)]);
      revokeUrl();
      urlRef.current = URL.createObjectURL(file);
      setPdfUrl(urlRef.current);
      setMessages([{ id: nextId++, role: "System", text: `Indexed ${res.filename || file.name}.` }]);
      setPhase("chat");
    } catch (err) {
      console.error(err);
      setUploadedFile(null);
      setError(err.message === "upload failed" ? "Upload failed. Is the backend running?" : err.message || "Upload failed.");
      setPhase("landing");
    }
  }, []);

  const handleClearDocuments = async () => {
    try {
      await clearDocuments();
      reset();
    } catch (err) {
      console.error(err);
      addMessage("System", `Couldn't clear the index: ${err.message || err}`, { tone: "error" });
    }
  };

  // TEMP: open /?preview=ingest to look at the processing screen on its own (remove when done)
  if (new URLSearchParams(window.location.search).get("preview") === "ingest") {
    return <IngestOverlay file={{ name: "Sample document.pdf", size: 182 * 1024 }} />;
  }

  return (
    <>
      {phase !== "chat" ? (
        <motion.div
          animate={
            phase === "ingesting"
              ? { scale: 0.965, filter: "blur(8px)" }
              : { scale: 1, filter: "none" }
          }
          transition={{ duration: 0.45, ease }}
        >
          <LandingPage
            onFile={startUpload}
            error={error}
            onError={setError}
            onClearError={() => setError("")}
          />
        </motion.div>
      ) : (
        <div key="chat">
          <Suspense fallback={null}>
            <ChatInterface
              messages={messages}
              addMessage={addMessage}
              chatEnabled
              uploadedFile={uploadedFile}
              pdfUrl={pdfUrl}
              onUploadNewPdf={reset}
              onClearDocuments={handleClearDocuments}
              layout={layout}
              onLayout={setLayout}
            />
          </Suspense>
        </div>
      )}

      {/* Top-level overlay so it dissolves directly over the entering ChatInterface */}
      <AnimatePresence>
        {phase === "ingesting" && <IngestOverlay key="ingest" file={uploadedFile} />}
      </AnimatePresence>
    </>
  );
}

export default App;
