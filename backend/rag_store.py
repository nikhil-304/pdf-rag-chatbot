# backend/rag_store.py
"""
Per-session, in-memory TF-IDF store.

One RAGStore holds exactly one uploaded document and belongs to exactly one chat
session, so nothing a user uploads can ever be retrieved by another user.
Nothing is written to disk and nothing is unpickled.
"""
from typing import IO, List, Tuple

import numpy as np
from pypdf import PdfReader
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

MAX_TOTAL_CHARS = 2_000_000  # extracted-text budget: stops decompression / text bombs
MAX_CHUNKS = 4000


class RAGStore:
    def __init__(self):
        self.filename = ""
        self.doc_texts: List[str] = []
        self.doc_meta: List[dict] = []
        self.vectorizer = None
        self.tfidf_matrix = None

    # ── parsing ──────────────────────────────────────────────────────────
    @staticmethod
    def parse_pdf(stream: IO[bytes], max_pages: int = 150) -> List[Tuple[int, str]]:
        """Return [(page_number, text)] for the PDF. Raises ValueError with a user-safe message."""
        try:
            reader = PdfReader(stream)
            if reader.is_encrypted:
                raise ValueError("Encrypted or password-protected PDFs are not supported.")
            n_pages = len(reader.pages)
            if n_pages > max_pages:
                raise ValueError(f"PDF has too many pages (maximum {max_pages} pages allowed).")
            texts, total = [], 0
            for i, page in enumerate(reader.pages, start=1):
                text = page.extract_text() or ""
                total += len(text)
                if total > MAX_TOTAL_CHARS:
                    raise ValueError("This PDF contains too much text to process.")
                texts.append((i, text))
            return texts
        except ValueError:
            raise
        except Exception as exc:  # malformed / hostile PDFs surface many pypdf error types
            raise ValueError("Could not read this PDF. It may be corrupted.") from exc

    def _chunk_page(self, page_text: str, page_no: int, size: int = 1000, overlap: int = 200):
        start, total = 0, len(page_text)
        while start < total:
            end = min(total, start + size)
            snippet = page_text[start:end].strip()
            if snippet:
                self.doc_texts.append(snippet)
                self.doc_meta.append({"filename": self.filename, "page": page_no})
            start += size - overlap

    # ── indexing ─────────────────────────────────────────────────────────
    def index_pdf(self, stream: IO[bytes], filename: str, max_pages: int = 150):
        parsed = self.parse_pdf(stream, max_pages=max_pages)
        self.filename = filename
        self.doc_texts, self.doc_meta = [], []
        for page_no, text in parsed:
            if text.strip():
                self._chunk_page(text, page_no)
            if len(self.doc_texts) > MAX_CHUNKS:
                raise ValueError("This PDF contains too much text to process.")
        if not self.doc_texts:
            raise ValueError("No readable text found. Scanned or image-only PDFs aren't supported.")
        self.vectorizer = TfidfVectorizer(stop_words="english", max_features=15000)
        self.tfidf_matrix = self.vectorizer.fit_transform(self.doc_texts)

    # ── retrieval ────────────────────────────────────────────────────────
    def retrieve(self, query: str, top_k: int = 5):
        if self.vectorizer is None or self.tfidf_matrix is None:
            return []
        sims = cosine_similarity(self.vectorizer.transform([query]), self.tfidf_matrix).flatten()
        out = []
        for idx in np.argsort(-sims)[:top_k]:
            if sims[idx] <= 0:
                continue
            out.append({"score": float(sims[idx]), "text": self.doc_texts[idx], "meta": self.doc_meta[idx]})
        return out
