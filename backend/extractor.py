from __future__ import annotations

import fitz  # PyMuPDF

WORDS_PER_PAGE = 500


def extract_text(file_bytes: bytes, file_type: str) -> list[str]:
    """Return a list of page strings for a PDF or TXT file."""
    if file_type == "txt":
        return _extract_txt(file_bytes)
    if file_type == "pdf":
        return _extract_pdf(file_bytes)
    raise ValueError("Unsupported file type")


def _extract_txt(file_bytes: bytes) -> list[str]:
    text = file_bytes.decode("utf-8", errors="ignore").replace("\r\n", "\n").replace("\r", "\n").strip()
    if not text:
        raise ValueError("The file is empty")

    pages: list[str] = []
    current_lines: list[str] = []
    current_words = 0

    def flush() -> None:
        nonlocal current_lines, current_words
        chunk = "\n".join(current_lines).strip()
        if chunk:
            pages.append(chunk)
        current_lines = []
        current_words = 0

    for line in text.split("\n"):
        words = line.split()
        if current_words > 0 and current_words + len(words) > WORDS_PER_PAGE:
            flush()
        if len(words) > WORDS_PER_PAGE:
            # A single line longer than one page: slice it into page-sized chunks.
            for i in range(0, len(words), WORDS_PER_PAGE):
                current_lines = [" ".join(words[i : i + WORDS_PER_PAGE])]
                current_words = len(current_lines[0].split())
                flush()
            continue
        current_lines.append(line)
        current_words += len(words)

    flush()
    if not pages:
        raise ValueError("The file is empty")
    return pages


def _extract_pdf(file_bytes: bytes) -> list[str]:
    try:
        doc = fitz.open(stream=file_bytes, filetype="pdf")
    except Exception as exc:
        raise ValueError("Could not read this PDF") from exc
    try:
        if doc.needs_pass:
            raise ValueError("This PDF is password protected")
        pages = [page.get_text("text").strip() for page in doc]
    finally:
        doc.close()
    if not any(pages):
        raise ValueError("This PDF has no selectable text (scanned PDFs are not supported)")
    return pages
