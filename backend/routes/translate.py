import re

import httpx
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import JSONResponse

from db import get_db
from models import AdhocTranslateRequest, TranslateRequest
from translator import (
    RateLimitError,
    TranslationError,
    TranslationNotFoundError,
    detect_language,
    translate_cached,
)

router = APIRouter()

_VALID_TEXT = re.compile(r"[A-Za-z0-9\u0900-\u097F]")


def _error(status: int, code: str, message: str) -> JSONResponse:
    return JSONResponse(status_code=status, content={"error": {"code": code, "message": message}})


def _validate(text: str) -> JSONResponse | None:
    if not text or not text.strip() or not _VALID_TEXT.search(text):
        return _error(400, "INVALID_INPUT", "Please select some text to translate.")
    return None


def _response(text: str, direction: str, result: dict) -> dict:
    return {
        "source_text": text,
        "direction": direction,
        "translation": result["translation"],
        "pronunciation": result.get("pronunciation"),
        "part_of_speech": result.get("part_of_speech"),
        "example": result.get("example"),
        "cached": bool(result.get("cached")),
    }


def _translate(text: str, direction: str, kind: str):
    try:
        result = translate_cached(text, direction, kind)
    except RateLimitError:
        return _error(
            429,
            "RATE_LIMITED",
            "Daily translation limit reached. Try again tomorrow or increase limit.",
        )
    except TranslationNotFoundError:
        return _error(404, "TRANSLATION_NOT_FOUND", "Could not translate this text.")
    except (TranslationError, httpx.HTTPError):
        return _error(502, "TRANSLATION_FAILED", "Translation service unavailable. Please try again.")
    return _response(text, direction, result)


@router.post("/translate")
def translate_selection(body: TranslateRequest, db=Depends(get_db)):
    invalid = _validate(body.text)
    if invalid:
        return invalid

    book = db.execute("select id, language from books where id = ?", (body.book_id,)).fetchone()
    if not book:
        raise HTTPException(status_code=404, detail="Book not found")

    # Direction is derived from the book's language — never chosen manually.
    direction = "en-hi" if book["language"] == "en" else "hi-en"
    return _translate(body.text, direction, body.type)


@router.post("/translate/adhoc")
def translate_adhoc(body: AdhocTranslateRequest):
    invalid = _validate(body.text)
    if invalid:
        return invalid

    if body.direction == "auto":
        direction = "en-hi" if detect_language(body.text) == "en" else "hi-en"
    else:
        direction = body.direction
    kind = "sentence" if any(ch.isspace() for ch in body.text.strip()) else "word"
    return _translate(body.text, direction, kind)
