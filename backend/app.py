from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address
from werkzeug.middleware.proxy_fix import ProxyFix
import os
import hashlib
import secrets
import threading
import time
from google import genai
from dotenv import load_dotenv
from werkzeug.utils import secure_filename
from rag_store import RAGStore
import logging
import magic

# Load API key from .env
load_dotenv()
api_key = os.getenv("GEMINI_API_KEY")

# Validate critical environment variables
if not api_key:
    raise ValueError("GEMINI_API_KEY environment variable is required but not set")

app = Flask(__name__)

# Respect reverse-proxy headers (e.g. ngrok / nginx) when enabled
if os.getenv("TRUST_PROXY", "0").lower() in ("1", "true", "yes"):
    app.wsgi_app = ProxyFix(app.wsgi_app, x_for=1, x_proto=1, x_host=1)

# Configure CORS with environment-specific origins (strict, no wildcard in production)
cors_origins = os.getenv(
    "CORS_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000"
).split(",")
CORS(app, origins=[origin.strip() for origin in cors_origins])


@app.after_request
def add_security_headers(response):
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    return response

# Configure structured logging
logging.basicConfig(
    level=logging.INFO if os.getenv("FLASK_ENV") == "production" else logging.DEBUG,
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S",
)
logger = logging.getLogger(__name__)

# Rate Limiter (in-memory storage, no Redis needed)
limiter = Limiter(
    key_func=get_remote_address,
    app=app,
    default_limits=["200 per hour"],
    storage_uri="memory://",
)

# Configure Gemini
genai_client = genai.Client(api_key=api_key)

# Initialize RAG store
rag_store = RAGStore()

# Simple in-memory response cache {cache_key: {"answer": ..., "sources": ..., "timestamp": ...}}
RESPONSE_CACHE = {}
CACHE_TTL_SECONDS = int(os.getenv("CACHE_TTL_SECONDS", 86400))  # 24 hours default
MAX_CACHE_ENTRIES = int(os.getenv("MAX_CACHE_ENTRIES", 500))

# Per-chat message limit (25 messages per chat by default)
MAX_CHAT_MESSAGES = int(os.getenv("MAX_CHAT_MESSAGES", 25))
MAX_QUERY_LENGTH = int(os.getenv("MAX_QUERY_LENGTH", 2000))
MAX_PDF_PAGES = int(os.getenv("MAX_PDF_PAGES", 150))
MAX_CHAT_SESSIONS = 1000
CHAT_SESSIONS = {}  # {chat_id: {"count": int, "ip": str, "created_at": float}}
IP_ACTIVE_CHAT = {}  # {ip: chat_id} fallback when caller omits chat_id
SESSION_LOCK = threading.Lock()

# Configure upload folder
UPLOAD_FOLDER = os.getenv("UPLOAD_FOLDER", "uploads")
MAX_UPLOAD_SIZE = int(os.getenv("MAX_UPLOAD_SIZE", 10485760))  # 10MB default

if not os.path.exists(UPLOAD_FOLDER):
    os.makedirs(UPLOAD_FOLDER)

app.config["MAX_CONTENT_LENGTH"] = MAX_UPLOAD_SIZE


# Auto-load existing PDFs on startup
def load_existing_pdfs():
    """Load and index any existing PDFs in the uploads folder"""
    try:
        if os.path.exists(UPLOAD_FOLDER):
            pdf_files = [
                f for f in os.listdir(UPLOAD_FOLDER) if f.lower().endswith(".pdf")
            ]
            logger.info(f"Found {len(pdf_files)} existing PDF files: {pdf_files}")

            # Only load if there are PDFs and we don't have documents already indexed
            if pdf_files and len(rag_store.doc_texts) == 0:
                # Clear existing documents to start fresh
                rag_store.clear_all_documents()

                for pdf_file in pdf_files:
                    filepath = os.path.join(UPLOAD_FOLDER, pdf_file)
                    logger.info(f"Indexing existing PDF: {pdf_file}")

                    try:
                        # Test if file can be read
                        with open(filepath, "rb") as test_file:
                            test_file.read(10)

                        # Index the PDF
                        rag_store.index_pdf(filepath, pdf_file)
                        logger.info(f"Successfully indexed {pdf_file}")

                    except Exception as pdf_error:
                        logger.error(f"Error indexing {pdf_file}: {pdf_error}")
                        continue

                logger.info(f"Loaded {len(rag_store.doc_texts)} document chunks total")
                logger.info(
                    f"Vectorizer created: {rag_store.vectorizer is not None}"
                )

                # Test retrieval if we have documents
                if len(rag_store.doc_texts) > 0:
                    test_results = rag_store.retrieve("test", top_k=1)
                    logger.debug(
                        f"Test retrieval returned {len(test_results)} results"
                    )
            else:
                logger.info(
                    "Skipping auto-load: either no PDFs found or documents already indexed"
                )
        else:
            logger.warning(f"Uploads folder {UPLOAD_FOLDER} does not exist")

    except Exception as e:
        logger.error(f"Error loading existing PDFs: {e}", exc_info=True)


# Load existing PDFs on startup
load_existing_pdfs()


ALLOWED_EXTENSIONS = {"pdf"}


def allowed_file(filename):
    return "." in filename and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS


def verify_pdf_magic(file_stream):
    """Verify file is actually a PDF by checking its magic bytes (file signature)."""
    file_stream.seek(0)
    file_header = file_stream.read(2048)
    file_stream.seek(0)
    mime = magic.from_buffer(file_header, mime=True)
    return mime == "application/pdf"


def get_cache_key(query: str, filename: str) -> str:
    """Generate a cache key from query + filename."""
    raw = f"{query.strip().lower()}|{filename}"
    return hashlib.sha256(raw.encode()).hexdigest()


def get_cached_response(cache_key: str):
    """Return cached response if it exists and hasn't expired."""
    if cache_key in RESPONSE_CACHE:
        entry = RESPONSE_CACHE[cache_key]
        if time.time() - entry["timestamp"] < CACHE_TTL_SECONDS:
            return entry
        else:
            del RESPONSE_CACHE[cache_key]
    return None


def set_cached_response(cache_key: str, answer: str, sources: list):
    """Store response in cache with bounded size."""
    if len(RESPONSE_CACHE) >= MAX_CACHE_ENTRIES:
        now = time.time()
        expired = [k for k, v in RESPONSE_CACHE.items() if now - v["timestamp"] >= CACHE_TTL_SECONDS]
        for k in expired:
            del RESPONSE_CACHE[k]
        if len(RESPONSE_CACHE) >= MAX_CACHE_ENTRIES:
            oldest_key = min(RESPONSE_CACHE, key=lambda k: RESPONSE_CACHE[k]["timestamp"])
            del RESPONSE_CACHE[oldest_key]
    RESPONSE_CACHE[cache_key] = {
        "answer": answer,
        "sources": sources,
        "timestamp": time.time(),
    }


def create_chat_session(ip: str) -> str:
    """Create a fresh chat session with a 25-message quota."""
    with SESSION_LOCK:
        if len(CHAT_SESSIONS) >= MAX_CHAT_SESSIONS:
            oldest_id = min(CHAT_SESSIONS, key=lambda k: CHAT_SESSIONS[k]["created_at"])
            del CHAT_SESSIONS[oldest_id]
        chat_id = secrets.token_urlsafe(16)
        CHAT_SESSIONS[chat_id] = {"count": 0, "ip": ip, "created_at": time.time()}
        IP_ACTIVE_CHAT[ip] = chat_id
        return chat_id


def consume_chat_message(chat_id: str | None, ip: str):
    """
    Validate and increment the per-chat message counter.
    Returns (allowed: bool, active_chat_id: str, used: int, remaining: int).
    """
    with SESSION_LOCK:
        active_id = chat_id if (chat_id and chat_id in CHAT_SESSIONS) else IP_ACTIVE_CHAT.get(ip)
        if not active_id or active_id not in CHAT_SESSIONS:
            if len(CHAT_SESSIONS) >= MAX_CHAT_SESSIONS:
                oldest_id = min(CHAT_SESSIONS, key=lambda k: CHAT_SESSIONS[k]["created_at"])
                del CHAT_SESSIONS[oldest_id]
            active_id = secrets.token_urlsafe(16)
            CHAT_SESSIONS[active_id] = {"count": 0, "ip": ip, "created_at": time.time()}
            IP_ACTIVE_CHAT[ip] = active_id

        session = CHAT_SESSIONS[active_id]
        if session["count"] >= MAX_CHAT_MESSAGES:
            return False, active_id, session["count"], 0

        session["count"] += 1
        used = session["count"]
        return True, active_id, used, max(0, MAX_CHAT_MESSAGES - used)


@app.route("/")
def home():
    return {"message": "Hello from Flask & Gemini RAG Chat"}


@app.route("/health", methods=["GET"])
def health():
    """Health check endpoint for uptime monitoring."""
    return jsonify({"status": "healthy", "uptime": "ok"}), 200


@app.route("/status", methods=["GET"])
def status():
    """Get status of indexed documents"""
    try:
        indexed_files = {}
        for meta in rag_store.doc_meta:
            filename = meta["filename"]
            if filename not in indexed_files:
                indexed_files[filename] = 0
            indexed_files[filename] += 1

        return jsonify(
            {
                "total_chunks": len(rag_store.doc_texts),
                "indexed_files": indexed_files,
                "has_vectorizer": rag_store.vectorizer is not None,
                "indexed_file_set": list(rag_store.indexed_files),
            }
        )
    except Exception as e:
        logger.error(f"Status error: {e}", exc_info=True)
        return jsonify({"error": "Could not retrieve status."}), 500


@app.route("/clear", methods=["POST"])
def clear_documents():
    """Clear all indexed documents"""
    try:
        rag_store.clear_all_documents()
        RESPONSE_CACHE.clear()
        with SESSION_LOCK:
            IP_ACTIVE_CHAT.pop(request.remote_addr, None)
        return jsonify({"message": "All documents cleared successfully"})
    except Exception as e:
        logger.error(f"Clear error: {e}", exc_info=True)
        return jsonify({"error": "Could not clear documents."}), 500


def sync_rag_with_files():
    """Sync RAG store with actual files in uploads folder"""
    try:
        # Get list of actual PDF files in uploads folder
        actual_files = set()
        if os.path.exists(UPLOAD_FOLDER):
            actual_files = {
                f for f in os.listdir(UPLOAD_FOLDER) if f.lower().endswith(".pdf")
            }

        # Get list of indexed files in RAG store
        indexed_files = rag_store.indexed_files.copy()

        # Remove documents that no longer exist in the uploads folder
        for filename in indexed_files:
            if filename not in actual_files:
                logger.info(f"Removing {filename} from index (file no longer exists)")
                rag_store.remove_document(filename)

        # Index new files that aren't in the RAG store yet
        for filename in actual_files:
            if not rag_store.is_document_indexed(filename):
                filepath = os.path.join(UPLOAD_FOLDER, filename)
                logger.info(f"Indexing new file: {filename}")
                rag_store.index_pdf(filepath, filename)

        logger.debug(f"Sync complete. Indexed files: {rag_store.indexed_files}")

    except Exception as e:
        logger.error(f"Error syncing RAG with files: {e}", exc_info=True)


@app.route("/upload", methods=["POST"])
@limiter.limit("3 per day")
def upload_pdf():
    try:
        if "file" not in request.files:
            return jsonify({"error": "No file part"}), 400

        file = request.files["file"]
        if file.filename == "":
            return jsonify({"error": "No file selected"}), 400

        # Check if request wants to replace all documents (default behavior)
        replace_all = request.form.get("replace_all", "true").lower() == "true"

        if file and allowed_file(file.filename):
            # Verify the file is actually a PDF using magic bytes
            if not verify_pdf_magic(file.stream):
                logger.warning(
                    f"Rejected upload from {request.remote_addr}: "
                    f"file '{file.filename}' failed magic number check"
                )
                return jsonify(
                    {"error": "Invalid file content. The file is not a valid PDF."}
                ), 400

            filename = secure_filename(file.filename)
            if not filename or not filename.lower().endswith(".pdf"):
                filename = f"document_{secrets.token_hex(4)}.pdf"
            filepath = os.path.join(UPLOAD_FOLDER, filename)

            # If replace_all is true, clear all previous documents and files
            if replace_all:
                logger.info("Replacing all previous documents...")
                # Clear all indexed documents
                rag_store.clear_all_documents()
                # Invalidate cache when documents change
                RESPONSE_CACHE.clear()

                # Delete all files in uploads folder except the new one
                if os.path.exists(UPLOAD_FOLDER):
                    for existing_file in os.listdir(UPLOAD_FOLDER):
                        if existing_file.lower().endswith(".pdf"):
                            existing_path = os.path.join(UPLOAD_FOLDER, existing_file)
                            try:
                                os.remove(existing_path)
                                logger.info(f"Removed previous file: {existing_file}")
                            except Exception as e:
                                logger.error(f"Error removing {existing_file}: {e}")

            # Save the new file
            file.save(filepath)

            # Index the PDF with RAG store
            try:
                rag_store.index_pdf(filepath, filename, max_pages=MAX_PDF_PAGES)
            except ValueError as ve:
                if os.path.exists(filepath):
                    os.remove(filepath)
                return jsonify({"error": str(ve)}), 400

            chat_id = create_chat_session(request.remote_addr)

            logger.info(
                f"Upload successful | ip={request.remote_addr} | file={filename} | "
                f"chunks={len(rag_store.doc_texts)}"
            )

            return jsonify(
                {
                    "message": "PDF uploaded and indexed successfully",
                    "filename": filename,
                    "replaced_previous": replace_all,
                    "total_documents": len(rag_store.doc_texts),
                    "chat_id": chat_id,
                    "max_messages": MAX_CHAT_MESSAGES,
                }
            )
        else:
            error_msg = "Invalid file type. Please upload a PDF."
            return jsonify({"error": error_msg}), 400

    except Exception as e:
        logger.error(f"Upload error | ip={request.remote_addr} | error={e}", exc_info=True)
        return jsonify({"error": "Failed to process PDF upload."}), 500


@app.route("/chat", methods=["POST"])
@limiter.limit("10 per minute")
def chat():
    try:
        data = request.get_json(silent=True) or {}
        if not isinstance(data, dict):
            return jsonify({"error": "Invalid JSON body."}), 400

        query = data.get("query", data.get("message", ""))
        if not isinstance(query, str) or not query.strip():
            return jsonify({"error": "No query provided"}), 400
        query = query.strip()
        if len(query) > MAX_QUERY_LENGTH:
            return jsonify({"error": f"Query too long (maximum {MAX_QUERY_LENGTH} characters)."}), 400

        try:
            k = max(1, min(int(data.get("k", 5)), 10))
        except (TypeError, ValueError):
            k = 5

        chat_id = data.get("chat_id")
        if chat_id is not None and not isinstance(chat_id, str):
            chat_id = None

        allowed, active_chat_id, used, remaining = consume_chat_message(chat_id, request.remote_addr)
        if not allowed:
            return jsonify(
                {
                    "error": f"You've reached the {MAX_CHAT_MESSAGES}-message limit for this chat. Upload a new PDF to start a fresh chat.",
                    "chat_id": active_chat_id,
                    "messages_used": used,
                    "messages_remaining": 0,
                }
            ), 429

        # First, sync RAG store with actual files in uploads folder
        sync_rag_with_files()

        logger.debug(
            f"Chat request | ip={request.remote_addr} | query={query[:50]}... | "
            f"indexed_docs={len(rag_store.doc_texts)}"
        )

        # Check if we have any documents at all
        if len(rag_store.doc_texts) == 0:
            # Try to reload PDFs in case they weren't loaded on startup
            logger.info("No documents found, trying to reload PDFs...")
            load_existing_pdfs()

            if len(rag_store.doc_texts) == 0:
                return (
                    jsonify(
                        {
                            "answer": "I don't have any documents loaded yet. Please "
                            "upload PDF documents using the upload feature, "
                            "then I can answer questions about their content.",
                            "sources": [],
                            "context_used": False,
                        }
                    ),
                    200,
                )

        # Check response cache before calling Gemini
        current_files = ",".join(sorted(rag_store.indexed_files))
        cache_key = get_cache_key(query, current_files)
        cached = get_cached_response(cache_key)
        if cached:
            logger.info(f"Cache hit | ip={request.remote_addr} | query={query[:50]}...")
            return jsonify(
                {
                    "answer": cached["answer"],
                    "sources": cached["sources"],
                    "context_used": True,
                    "cached": True,
                    "chat_id": active_chat_id,
                    "messages_used": used,
                    "messages_remaining": remaining,
                }
            )

        # Retrieve relevant documents using RAG
        relevant_docs = rag_store.retrieve(query, top_k=k)
        logger.debug(f"Retrieved {len(relevant_docs)} relevant documents")

        # Prepare context for Gemini
        context = ""
        sources = []
        if relevant_docs:
            context = "\n\nRelevant information from uploaded documents:\n"
            for i, doc in enumerate(relevant_docs, 1):
                context += f"\n{i}. {doc['text']}\n"
                sources.append(
                    {
                        "filename": doc["meta"]["filename"],
                        "page": doc["meta"]["page"],
                        "score": doc["score"],
                    }
                )

        # If no relevant documents found, but we have documents indexed,
        # provide a general response about the documents
        if not relevant_docs and len(rag_store.doc_texts) > 0:
            # Get a sample of text from all documents
            sample_texts = []
            seen_files = set()
            for i, meta in enumerate(rag_store.doc_meta[:10]):  # First 10 chunks
                if meta["filename"] not in seen_files:
                    sample_texts.append(
                        f"From {meta['filename']}: {rag_store.doc_texts[i][:200]}..."
                    )
                    seen_files.add(meta["filename"])

            context = "\n\nAvailable document content:\n" + "\n\n".join(sample_texts)
            sources = [
                {"filename": f, "page": "multiple", "score": 0.0} for f in seen_files
            ]

        # Create enhanced prompt for Gemini
        if not context and len(rag_store.doc_texts) > 0:
            # Fallback: use first few document chunks if no specific matches
            context = "\n\nDocument content:\n"
            for i in range(min(5, len(rag_store.doc_texts))):
                context += f"\n{i+1}. {rag_store.doc_texts[i]}\n"
                if not sources:
                    sources.append(
                        {
                            "filename": rag_store.doc_meta[i]["filename"],
                            "page": rag_store.doc_meta[i]["page"],
                            "score": 0.5,
                        }
                    )

        prompt = f"""Based on the following context from uploaded documents, please answer the question: "{query}"

{context}

Please provide a helpful and accurate answer based on the information provided. If the context doesn't contain relevant information, please say so and provide a general response."""

        # Call Gemini with graceful error handling for API failures
        try:
            response = genai_client.models.generate_content(
                model="gemini-2.5-flash-lite", contents=prompt
            )
            answer_text = response.text
        except Exception as gemini_error:
            logger.error(
                f"Gemini API error | ip={request.remote_addr} | error={gemini_error}"
            )
            return jsonify(
                {
                    "error": "The AI service is temporarily unavailable. Please try again in a moment.",
                    "sources": sources,
                    "context_used": len(relevant_docs) > 0,
                }
            ), 503

        # Cache the successful response
        set_cached_response(cache_key, answer_text, sources)

        return jsonify(
            {
                "answer": answer_text,
                "sources": sources,
                "context_used": len(relevant_docs) > 0,
                "chat_id": active_chat_id,
                "messages_used": used,
                "messages_remaining": remaining,
            }
        )

    except Exception as e:
        logger.error(f"Chat error | ip={request.remote_addr} | error={e}", exc_info=True)
        return jsonify({"error": "An internal error occurred. Please try again."}), 500


@app.errorhandler(429)
def ratelimit_handler(e):
    logger.warning(f"Rate limit exceeded | ip={request.remote_addr} | endpoint={request.path}")
    if request.path == "/upload":
        msg = "Daily upload limit reached (3 PDFs per day). Please come back tomorrow!"
    elif request.path == "/chat":
        msg = "Too many messages sent too quickly. Please wait a minute and try again."
    else:
        msg = "Too many requests. Please slow down and try again later."
    return jsonify({"error": msg}), 429


@app.errorhandler(413)
def too_large(e):
    return jsonify({"error": "File too large. Maximum size is 10MB."}), 413


if __name__ == "__main__":
    app.run(port=5000, debug=os.getenv("FLASK_ENV") != "production")
