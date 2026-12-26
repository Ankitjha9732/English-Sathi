from __future__ import annotations

import re

import fitz  # PyMuPDF

WORDS_PER_PAGE = 500

_PAGE_NUMBER_RE = re.compile(
    r"^(?:page\s*)?(?:\d{1,4}|[ivxlcdm]{1,7})(?:\s*(?:of|/)\s*\d{1,4})?$",
    re.IGNORECASE,
)
_WHITESPACE_RE = re.compile(r"\s+")
_DIGITS_RE = re.compile(r"\d+")
_BAND_TOP = 0.09
_BAND_BOTTOM = 0.91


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


def _line_text(line: dict) -> str:
    return "".join(span.get("text", "") for span in line.get("spans", [])).strip()


def _join_lines(lines: list[str]) -> str:
    """Join wrapped PDF lines into a paragraph, repairing hyphenated breaks."""
    out = ""
    for raw in lines:
        text = raw.strip()
        if not text:
            continue
        if not out:
            out = text
        elif out.endswith("-") and len(out) >= 2 and out[-2].isalpha():
            if text[0].islower():
                out = out[:-1] + text
            else:
                out = out + text
        else:
            out = f"{out} {text}"
    return out


def _band_signature(text: str) -> str:
    return _DIGITS_RE.sub("#", _WHITESPACE_RE.sub(" ", text)).strip().lower()


def _extract_pdf(file_bytes: bytes) -> list[str]:
    try:
        doc = fitz.open(stream=file_bytes, filetype="pdf")
    except Exception as exc:
        raise ValueError("Could not read this PDF") from exc

    try:
        if doc.needs_pass:
            raise ValueError("This PDF is password protected")

        page_count = doc.page_count
        raw_pages: list[list[list[dict]]] = []
        band_hits: dict[str, set[int]] = {}

        for page_index, page in enumerate(doc):
            height = float(page.rect.height) or 1.0
            blocks: list[list[dict]] = []
            page_dict = page.get_text("dict")
            for block in page_dict.get("blocks", []):
                if block.get("type") != 0:
                    continue
                lines: list[dict] = []
                for line in block.get("lines", []):
                    text = _line_text(line)
                    if not text:
                        continue
                    bbox = line.get("bbox") or (0, 0, 0, 0)
                    y0 = float(bbox[1])
                    y1 = float(bbox[3])
                    band = "top" if y1 <= height * _BAND_TOP else "bottom" if y0 >= height * _BAND_BOTTOM else ""
                    lines.append({"text": text, "band": band})
                    if band:
                        signature = f"{band}:{_band_signature(text)}"
                        band_hits.setdefault(signature, set()).add(page_index)
                if lines:
                    blocks.append(lines)
            raw_pages.append(blocks)
    finally:
        doc.close()

    repeated: set[str] = set()
    if page_count >= 3:
        minimum_hits = max(3, int(page_count * 0.4 + 0.999))
        repeated = {
            signature for signature, hits in band_hits.items() if len(hits) >= minimum_hits
        }

    pages: list[str] = []
    for blocks in raw_pages:
        paragraphs: list[str] = []
        for lines in blocks:
            kept: list[str] = []
            for line in lines:
                text = line["text"]
                band = line["band"]
                if band:
                    signature = f"{band}:{_band_signature(text)}"
                    if signature in repeated or _PAGE_NUMBER_RE.fullmatch(text):
                        continue
                kept.append(text)
            paragraph = _join_lines(kept)
            if paragraph:
                paragraphs.append(paragraph)
        pages.append("\n\n".join(paragraphs))

    if not any(page.strip() for page in pages):
        raise ValueError("This PDF has no selectable text (scanned PDFs are not supported)")
    return pages
