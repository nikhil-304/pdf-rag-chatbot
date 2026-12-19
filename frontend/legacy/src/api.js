import config from "./config.js";

const API_BASE = config.API_BASE;

// The backend now isolates every upload in its own chat session. The id comes back from /upload
// and has to accompany /chat and /clear. (This is the only change from the original 2025 UI.)
let currentChatId = null;

async function readError(res, fallback) {
  try {
    const data = await res.json();
    if (data?.error) return data.error;
  } catch {
    /* non-JSON error body */
  }
  return fallback;
}

export async function uploadPdf(file, replaceAll = true) {
  const fd = new FormData();
  fd.append("file", file);
  fd.append("replace_all", replaceAll.toString());
  if (currentChatId) fd.append("chat_id", currentChatId);
  const res = await fetch(`${API_BASE}/upload`, { method: "POST", body: fd });
  if (!res.ok) throw new Error(await readError(res, "upload failed"));
  const data = await res.json();
  currentChatId = data.chat_id || null;
  return data;
}

export async function askQuestion(query, k = 5) {
  const res = await fetch(`${API_BASE}/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, k, chat_id: currentChatId }),
  });
  if (!res.ok) throw new Error(await readError(res, "chat failed"));
  const data = await res.json(); // { answer, sources, chat_id, ... }
  if (data.chat_id) currentChatId = data.chat_id;
  return data;
}

export async function clearDocuments() {
  const id = currentChatId;
  currentChatId = null;
  const res = await fetch(`${API_BASE}/clear`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: id }),
  });
  if (!res.ok) throw new Error(await readError(res, "clear failed"));
  return res.json();
}

export async function getStatus() {
  const res = await fetch(`${API_BASE}/status`);
  if (!res.ok) throw new Error("status check failed");
  return res.json();
}
