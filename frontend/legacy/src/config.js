// Environment Configuration
//
// /old is a static build that is baked once but served in two places: on localhost while developing and on
// the real site. The build-time MODE can't know which, so the API base is chosen at RUNTIME from the hostname.
const isLocal =
  typeof window !== "undefined" && ["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname);

const API_BASE = isLocal
  ? "http://127.0.0.1:5000"
  : import.meta.env.VITE_API_BASE || "https://pdf-rag-backend-u3ba.onrender.com";

const config = {
  API_BASE,
  MAX_FILE_SIZE: 10 * 1024 * 1024, // 10MB
  ALLOWED_FILE_TYPES: ["application/pdf"],
  UPLOAD_TIMEOUT: 60000, // 60 seconds
};

export default config;
