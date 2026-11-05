import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import LandingPage from "./components/LandingPage";
import ChatInterface from "./components/ChatInterface";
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
  // null until the user picks one on their first PDF; remembered after that
  const [layout, setLayoutState] = useState(() => {
    try {
      const v = localStorage.getItem("pdfchat.layout");
      return v === "split" || v === "focus" ? v : null;
    } catch {
      return null;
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
    <AnimatePresence mode="wait">
      {phase !== "chat" ? (
        <motion.div
          key="landing"
          exit={{ opacity: 0, scale: 0.985, filter: "blur(10px)" }}
          transition={{ duration: 0.45, ease }}
        >
          <LandingPage
            onFile={startUpload}
            error={error}
            onError={setError}
            onClearError={() => setError("")}
          />
          <AnimatePresence>{phase === "ingesting" && <IngestOverlay key="ingest" file={uploadedFile} />}</AnimatePresence>
        </motion.div>
      ) : (
        <motion.div
          key="chat"
          initial={{ opacity: 0, scale: 1.02 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7, ease }}
        >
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
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default App;
