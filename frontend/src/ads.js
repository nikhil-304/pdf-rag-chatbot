/**
 * Sponsored slot: the data side.
 *
 * The ads below are DEMO ads from made-up brands, so you can see and test the interface. They earn nothing.
 * To earn, replace them with real sponsors / affiliate links (or an ad network), see the README section
 * "Sponsored slot".
 *
 * Privacy rule baked in: matching looks ONLY at the question the user typed, locally in the browser.
 * Nothing from the uploaded PDF and nothing about the user is sent anywhere.
 */
import { BookOpen, Files, PenLine, Receipt, Scale } from "lucide-react";

export const ADS = [
  {
    id: "northwind",
    brand: "Northwind Notes",
    title: "Turn any PDF into flashcards",
    body: "Study smarter: auto-generate quizzes and flashcards from your chapters in one click.",
    cta: "Try it free",
    url: "https://example.com/northwind?utm_source=pdfchat&utm_medium=ad",
    Icon: BookOpen,
    tone: "sky",
    keywords: ["study", "exam", "learn", "quiz", "chapter", "summar", "revise", "notes", "lecture", "course", "key takeaway"],
  },
  {
    id: "ledgerly",
    brand: "Ledgerly",
    title: "Invoices that chase themselves",
    body: "Send invoices, track what's due and get paid faster. No spreadsheets needed.",
    cta: "See how",
    url: "https://example.com/ledgerly?utm_source=pdfchat&utm_medium=ad",
    Icon: Receipt,
    tone: "mint",
    keywords: ["invoice", "total", "payment", "due", "amount", "tax", "bill", "refund", "price", "cost", "budget", "salary", "revenue"],
  },
  {
    id: "clauseable",
    brand: "Clauseable",
    title: "Contracts in plain English",
    body: "Spot risky clauses and deadlines before you sign. Built for people who aren't lawyers.",
    cta: "Learn more",
    url: "https://example.com/clauseable?utm_source=pdfchat&utm_medium=ad",
    Icon: Scale,
    tone: "lilac",
    keywords: ["contract", "clause", "terminat", "notice", "agreement", "penalt", "legal", "liab", "party", "obligation", "risk", "lease"],
  },
  {
    id: "signly",
    brand: "Signly",
    title: "Sign any PDF in seconds",
    body: "Fill forms and collect legally binding signatures, right from your browser.",
    cta: "Sign now",
    url: "https://example.com/signly?utm_source=pdfchat&utm_medium=ad",
    Icon: PenLine,
    tone: "tomato",
    keywords: ["sign", "form", "application", "resume", "cv", "apply", "deadline", "date"],
  },
  {
    id: "pdftoolkit",
    brand: "PDF Toolkit",
    title: "Merge, split and compress PDFs",
    body: "Everything you need to tidy up documents before you share them. Runs in your browser.",
    cta: "Open toolkit",
    url: "https://example.com/pdftoolkit?utm_source=pdfchat&utm_medium=ad",
    Icon: Files,
    tone: "sun",
    keywords: [],
  },
];

/** The DEMO sponsor ads show only with `?ads=1` or VITE_ADS_ENABLED=1. By default the slot shows the maker card instead. */
export function adsEnabled() {
  try {
    const q = new URLSearchParams(window.location.search);
    if (q.get("ads") === "0") return false;
    return String(import.meta.env.VITE_ADS_ENABLED).trim() === "1" || q.has("ads");
  } catch {
    return false;
  }
}

/** The "Built by / Open to work" card. On by default; turn off with VITE_MAKER_CARD=0 (or ?maker=0 while testing). */
export function makerCardEnabled() {
  try {
    if (new URLSearchParams(window.location.search).get("maker") === "0") return false;
    return String(import.meta.env.VITE_MAKER_CARD).trim() !== "0";
  } catch {
    return true;
  }
}

/**
 * Pick the ad that best matches the user's question (keywords, locally). `?ad=ledgerly` forces one for testing.
 * Falls back to the general-purpose ad so the slot is never empty.
 */
export function pickAd(question = "") {
  try {
    const forced = new URLSearchParams(window.location.search).get("ad");
    const hit = forced && ADS.find((a) => a.id === forced);
    if (hit) return hit;
  } catch {
    /* ignore */
  }
  const q = question.toLowerCase();
  let best = null;
  let bestScore = 0;
  for (const ad of ADS) {
    const score = ad.keywords.reduce((s, k) => s + (q.includes(k) ? 1 : 0), 0);
    if (score > bestScore) {
      best = ad;
      bestScore = score;
    }
  }
  return best || ADS[ADS.length - 1];
}

/** Hook points: wire these to your analytics when you have real sponsors. */
export const trackAd = (event, ad) => {
  if (import.meta.env.DEV) console.info(`[ad] ${event}`, ad.id);
};

/**
 * Tip jar. Hidden until you configure it, so nothing shows before you have an account.
 *   VITE_TIP_URL  e.g. https://ko-fi.com/yourname  or  https://buymeacoffee.com/yourname
 *   VITE_UPI_ID   e.g. yourname@okaxis  (India: no platform account needed)
 * To preview locally (npm run dev / dev:mock ONLY) add  ?tip=https://ko-fi.com/demo  and/or  ?upi=demo@upi  to the URL.
 * The URL override is disabled in production builds on purpose: otherwise anyone could craft a link to your site
 * that shows THEIR payment details under your brand.
 */
export function tipConfig() {
  try {
    const q = import.meta.env.DEV ? new URLSearchParams(window.location.search) : new URLSearchParams();
    const url = q.get("tip") || String(import.meta.env.VITE_TIP_URL || "").trim();
    const upi = q.get("upi") || String(import.meta.env.VITE_UPI_ID || "").trim();
    return { url: /^https?:\/\//i.test(url) ? url : "", upi };
  } catch {
    return { url: "", upi: "" };
  }
}
