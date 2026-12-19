# 📚 PDFChat — Complete Project Guide

This folder explains **everything** about this project, from zero. You do not need to know anything about
RAG, Flask, React or AI to start. By the end you should be able to explain every file, every decision and
every trade-off in an interview.

> **How to read these docs:** go in order. Each file builds on the one before it.
> Diagrams are written in [Mermaid](https://mermaid.js.org/) and render automatically on GitHub.
> If you are reading in an editor that does not render them, the text around each diagram says the same thing.

## Reading order

| # | File | What you will learn | Time |
|---|------|---------------------|------|
| 1 | [01-big-picture.md](01-big-picture.md) | What the app does, what RAG is, the whole system on one page, tech stack and *why* each tool was picked | 15 min |
| 2 | [02-request-flow.md](02-request-flow.md) | Exactly what happens, step by step, when you upload a PDF and when you ask a question (with real JSON) | 15 min |
| 3 | [03-rag-chunking-and-search.md](03-rag-chunking-and-search.md) | How a PDF becomes chunks, what TF-IDF and cosine similarity are, a worked example, how the prompt is built | 20 min |
| 4 | [04-backend-deep-dive.md](04-backend-deep-dive.md) | `app.py` and `rag_store.py` explained part by part (Flask, limiter, CORS, sessions, errors) | 25 min |
| 5 | [05-sessions-storage-privacy.md](05-sessions-storage-privacy.md) | **Where the PDF lives, why it is not stored, what a session is, how clearing works** | 15 min |
| 6 | [06-security.md](06-security.md) | Every attack we defend against, what was broken before and how it was fixed, what is still open | 20 min |
| 7 | [07-frontend-architecture.md](07-frontend-architecture.md) | React, Vite, Tailwind, Framer Motion; how the app switches screens; state; `api.js` | 20 min |
| 8 | [08-frontend-files.md](08-frontend-files.md) | A tour of **every** frontend file: what it does and why it exists | 25 min |
| 9 | [09-performance.md](09-performance.md) | Why the site was stuttering (especially Firefox) and what was changed | 15 min |
| 10 | [10-run-test-deploy.md](10-run-test-deploy.md) | Environment variables, running locally, mock mode, deploying, the "one worker" rule | 10 min |
| 11 | [11-interview-prep.md](11-interview-prep.md) | 30-second pitch, the questions interviewers actually ask, honest limitations, future improvements | 20 min |
| 12 | [12-glossary.md](12-glossary.md) | Every term in plain English | reference |

## The project in five sentences

1. You drop a PDF on the website.
2. The **backend** reads the text out of it, cuts the text into small pieces called **chunks**, and builds a search index over them — all in memory.
3. When you ask a question, the backend **finds the few chunks most related to the question** (this is the "R" in RAG: *Retrieval*).
4. It hands only those chunks plus your question to **Google Gemini**, which writes the answer (*Generation*).
5. The answer comes back with **page numbers**; clicking one jumps the PDF viewer to that page.

## One diagram to remember

```mermaid
flowchart LR
    U[👤 User's browser<br/>React app] -- "1. PDF file" --> B[🐍 Flask backend]
    B -- "2. text → chunks → TF-IDF index<br/>(kept in RAM, file bytes dropped)" --> S[(Session in memory<br/>keyed by chat_id)]
    U -- "3. question + chat_id" --> B
    B -- "4. top matching chunks" --> S
    B -- "5. chunks + question" --> G[✨ Google Gemini]
    G -- "6. answer" --> B
    B -- "7. answer + page numbers" --> U
```

## Where things are

```
rag-chat/
├── backend/        Python / Flask API  →  docs 03, 04, 05, 06
├── frontend/       React / Vite app    →  docs 07, 08, 09
├── docs/           you are here
├── screenshots/    images used by the README
└── start-production.bat / .sh
```
