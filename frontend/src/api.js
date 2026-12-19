import config from "./config.js";
import * as mock from "./mockApi.js";

const API_BASE = config.API_BASE;
let currentChatId = null;

async function readError(res, fallback) {
  try {
    const data = await res.json();
    if (data?.error) return data.error;
  } catch {
    /* ignore non-JSON error body */
  }
  return fallback;
}

export async function uploadPdf(file, replaceAll = true) {
  if (mock.isMock()) return mock.uploadPdf(file);
  const fd = new FormData();
  fd.append("file", file);
  fd.append("replace_all", replaceAll.toString());
  if (currentChatId) fd.append("chat_id", currentChatId); // lets the server free the previous chat
  const res = await fetch(`${API_BASE}/upload`, {
    method: "POST",
    body: fd,
  });
  if (!res.ok) throw new Error(await readError(res, "Upload failed."));
  const data = await res.json();
  currentChatId = data.chat_id || null;
  return data;
}

export async function askQuestion(query, k = 5) {
  if (mock.isMock()) return mock.askQuestion(query);
  const res = await fetch(`${API_BASE}/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, k, chat_id: currentChatId }),
  });
  if (!res.ok) {
    throw new Error(await readError(res, "Chat request failed."));
  }
  const data = await res.json(); // { answer, sources, chat_id, messages_used, messages_remaining }
  if (data.chat_id) currentChatId = data.chat_id;
  return data;
}

export async function clearDocuments() {
  if (mock.isMock()) return mock.clearDocuments();
  const id = currentChatId;
  currentChatId = null;
  const res = await fetch(`${API_BASE}/clear`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: id }),
  });
  if (!res.ok) throw new Error(await readError(res, "Could not clear documents."));
  return res.json();
}

export async function getStatus() {
  if (mock.isMock()) return mock.getStatus();
  const res = await fetch(`${API_BASE}/status`, {
    method: "GET",
  });
  if (!res.ok) throw new Error("status check failed");
  return res.json();
}
