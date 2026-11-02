// Local-only fake backend so the chat UI can be tested without the Python server.
// Enable with  http://localhost:5173/?mock=1   or   npm run dev:mock
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let filename = "document.pdf";

const ANSWERS = [
  {
    answer:
      "## Summary\nThis is a **mock answer** so you can check the layout.\n\n- First point from the document\n- Second point with `inline code`\n- Third point\n\nThe key figure appears on page 2.",
    pages: [2, 1],
  },
  {
    answer: "The notice period is **30 days**, as set out in the termination clause. Either party may end the agreement in writing.",
    pages: [3],
  },
  {
    answer:
      "Here is a longer reply to test scrolling and wrapping in the chat panel. ".repeat(6) + "\n\n### Details\n1. One\n2. Two\n3. Three",
    pages: [1, 2, 3],
  },
];
let n = 0;

export const isMock = () => {
  try {
    return String(import.meta.env.VITE_MOCK).trim() === "1" || new URLSearchParams(window.location.search).has("mock");
  } catch {
    return false;
  }
};

export async function uploadPdf(file) {
  await wait(600);
  filename = file.name;
  return { filename: file.name, chunks: 42 };
}

export async function askQuestion() {
  await wait(1400);
  const a = ANSWERS[n++ % ANSWERS.length];
  return { answer: a.answer, sources: a.pages.map((page) => ({ filename, page })) };
}

export const clearDocuments = async () => {
  await wait(200);
  return { ok: true };
};
export const getStatus = async () => ({ status: "mock" });
