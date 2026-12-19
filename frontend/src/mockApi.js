// Fake backend: no server, no Gemini key, no network. Used by
//   /demo                      (the public demo page: the real UI, every response stubbed)
//   ?mock=1  /  npm run dev:mock   (local UI work)
// Answers are canned and chosen by keywords in the question, so a live demo feels responsive.
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let filename = "document.pdf";

/** true on the /demo page: the real UI, but every response is stubbed. */
export const isDemo = () => {
  try {
    const p = window.location.pathname;
    return p === "/demo" || p.startsWith("/demo/");
  } catch {
    return false;
  }
};

export const isMock = () => {
  try {
    return (
      isDemo() ||
      String(import.meta.env.VITE_MOCK).trim() === "1" ||
      new URLSearchParams(window.location.search).has("mock")
    );
  } catch {
    return false;
  }
};

/** [keywords that trigger it, answer, cited pages]. First match wins; the rest rotate through FALLBACKS. */
const SCRIPTED = [
  [
    ["summar", "about", "overview", "tl;dr", "gist"],
    "## Summary\nThis is a **sample answer** for the demo, so you can see how replies look.\n\n- The document opens with its purpose and scope\n- The middle sections cover the main details and figures\n- The closing section lists conclusions and next steps\n\nThe key figures appear on page 2.",
    [1, 2],
  ],
  [
    ["takeaway", "key point", "main point", "important", "highlight"],
    "Here are the **key takeaways**:\n\n1. The main objective is stated up front on page 1\n2. The critical numbers are collected on page 2\n3. Obligations and deadlines are listed on page 3\n\nEach point above links to the page it came from.",
    [1, 2, 3],
  ],
  [
    ["notice", "terminate", "cancel", "refund", "penalt", "clause"],
    "The relevant clause says either party may end the agreement with **30 days' written notice**. Early termination can carry a fee, described in the same section.",
    [3],
  ],
  [
    ["date", "deadline", "when", "due", "timeline", "schedule"],
    "The important dates are:\n\n- **Start date:** listed on page 1\n- **Review milestone:** mid-document, page 2\n- **Final deadline:** page 3\n\nThis is demo text, so the dates are illustrative.",
    [1, 3],
  ],
  [
    ["who", "author", "signed", "name", "contact", "person"],
    "The document names its author and the signing parties on the first page. In the demo, answers like this are scripted. With the real backend, Gemini reads the matching passages and answers from them.",
    [1],
  ],
  [
    ["simple", "explain", "eli5", "plain", "easy"],
    "In plain words: the document says **what is being agreed, who does what, and by when**. Everything else is detail that supports those three ideas.",
    [1, 2],
  ],
  [
    ["hello", "hi ", "hey", "who are you", "what are you"],
    "I'm PDFChat's **demo assistant**. In this demo my answers are scripted, so no AI model is called. On the live app I answer from your own PDF and cite the pages.",
    [],
  ],
];

const FALLBACKS = [
  {
    answer:
      "This is a **demo answer**. The real app would search your PDF, pick the most relevant passages, and have Gemini write a reply from them.\n\n- Answers cite the pages they came from\n- Click a page chip to jump there in the viewer\n- Nothing here was sent to a server",
    pages: [2, 1],
  },
  {
    answer:
      "Sample reply for the demo. Try asking to **summarize**, for the **key takeaways**, the **notice period**, or the **important dates** to see different scripted answers.",
    pages: [1],
  },
  {
    answer: "Here is a longer reply to show scrolling and wrapping in the chat panel. ".repeat(5) + "\n\n### Details\n1. One\n2. Two\n3. Three",
    pages: [1, 2, 3],
  },
];
let n = 0;

export async function uploadPdf(file) {
  await wait(600);
  filename = file.name;
  return { filename: file.name, chunks: 42 };
}

export async function askQuestion(query = "") {
  await wait(1100);
  const q = ` ${String(query).toLowerCase()} `;
  const hit = SCRIPTED.find(([keys]) => keys.some((k) => q.includes(k)));
  const [answer, pages] = hit ? [hit[1], hit[2]] : (({ answer, pages }) => [answer, pages])(FALLBACKS[n++ % FALLBACKS.length]);
  return { answer, sources: pages.map((page) => ({ filename, page })) };
}

export const clearDocuments = async () => {
  await wait(200);
  return { ok: true };
};
export const getStatus = async () => ({ status: "mock" });
