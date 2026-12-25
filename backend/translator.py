"""Translation provider + file-based cache + optional LLM helper."""
from __future__ import annotations

import hashlib
import html
import json
import os
import re
import threading
from pathlib import Path
from typing import Protocol

import httpx
from fastapi import HTTPException
from langdetect import DetectorFactory, LangDetectException, detect

from db import DATA_DIR

DetectorFactory.seed = 0

CACHE_PATH = DATA_DIR / "cache.json"
_DEVANAGARI = re.compile(r"[\u0900-\u097F]")


# ---------------------------------------------------------------------------
# Language detection
# ---------------------------------------------------------------------------


def detect_language(text: str) -> str:
    """Return 'hi' for Hindi (Devanagari) text, otherwise 'en'."""
    sample = (text or "")[:2000].strip()
    if not sample:
        return "en"

    devanagari = len(_DEVANAGARI.findall(sample))
    if devanagari > 0 and (devanagari >= 5 or devanagari / len(sample) > 0.01):
        return "hi"

    try:
        lang = detect(sample)
    except LangDetectException:
        return "en"
    if lang in {"hi", "mr", "ne"}:
        return "hi"
    return "en"


# ---------------------------------------------------------------------------
# Translation errors
# ---------------------------------------------------------------------------


class TranslationError(Exception):
    """Base error for translation failures."""


class RateLimitError(TranslationError):
    """MyMemory daily quota exhausted."""


class TranslationNotFoundError(TranslationError):
    """Provider returned the source text unchanged."""


# ---------------------------------------------------------------------------
# Translation provider (MyMemory — free, no API key)
# ---------------------------------------------------------------------------


class TranslationProvider(Protocol):
    def translate(self, text: str, direction: str) -> str:
        ...


_LANGUAGES = ("en", "hi")
_SENTENCE_SPLIT = re.compile(r"(?<=[.?!।])\s+")
_MYMEMORY_URL = "https://api.mymemory.translated.net/get"
_MAX_CHUNK_CHARS = 500


def _hard_split(text: str, limit: int) -> list[str]:
    """Split text into pieces <= limit chars, preferring word boundaries."""
    pieces: list[str] = []
    current = ""
    for word in text.split():
        if len(word) > limit:
            if current:
                pieces.append(current)
                current = ""
            for start in range(0, len(word), limit):
                pieces.append(word[start : start + limit])
            continue
        candidate = word if not current else f"{current} {word}"
        if len(candidate) <= limit:
            current = candidate
        else:
            pieces.append(current)
            current = word
    if current:
        pieces.append(current)
    return pieces


def _chunk_text(text: str, limit: int = _MAX_CHUNK_CHARS) -> list[str]:
    """Split text into <= limit-char chunks at sentence boundaries."""
    if len(text) <= limit:
        return [text]

    chunks: list[str] = []
    current = ""
    for sentence in _SENTENCE_SPLIT.split(text):
        sentence = sentence.strip()
        if not sentence:
            continue
        if len(sentence) > limit:
            if current:
                chunks.append(current)
                current = ""
            chunks.extend(_hard_split(sentence, limit))
            continue
        candidate = sentence if not current else f"{current} {sentence}"
        if len(candidate) <= limit:
            current = candidate
        else:
            chunks.append(current)
            current = sentence
    if current:
        chunks.append(current)
    return chunks or [text[:limit]]


class MyMemoryTranslator:
    """MyMemory Translation API — free, no API key."""

    TIMEOUT = 10.0
    MAX_CHUNK_CHARS = _MAX_CHUNK_CHARS

    def _email(self) -> str | None:
        email = os.getenv("MYMEMORY_EMAIL", "").strip()
        return email or None

    def _request_json(self, text: str, langpair: str) -> dict:
        params = {"q": text, "langpair": langpair}
        email = self._email()
        if email:
            params["de"] = email

        last_error: Exception | None = None
        for attempt in range(2):
            try:
                resp = httpx.get(_MYMEMORY_URL, params=params, timeout=self.TIMEOUT)
            except httpx.TimeoutException as exc:
                raise TranslationError("Translation request timed out") from exc
            except httpx.RequestError as exc:
                last_error = exc
                if attempt == 0:
                    continue
                raise TranslationError(f"Translation network error: {exc}") from exc

            if resp.status_code == 429:
                raise RateLimitError("MyMemory daily translation limit reached")
            if resp.status_code >= 500:
                last_error = TranslationError(f"MyMemory returned HTTP {resp.status_code}")
                if attempt == 0:
                    continue
                raise last_error
            if resp.status_code != 200:
                raise TranslationError(f"MyMemory returned HTTP {resp.status_code}")

            try:
                data = resp.json()
            except ValueError as exc:
                raise TranslationError("MyMemory returned invalid JSON") from exc
            if not isinstance(data, dict):
                raise TranslationError("MyMemory returned an unexpected response")
            return data

        raise TranslationError(f"Translation failed: {last_error}")

    def _translate_chunk(self, text: str, langpair: str, source: str, target: str) -> str:
        data = self._request_json(text, langpair)
        response_data = data.get("responseData")
        translated = ""
        if isinstance(response_data, dict):
            translated = str(response_data.get("translatedText") or "")
        translated = html.unescape(translated).strip()
        upper = translated.upper()

        if "QUERY LENGTH LIMIT EXCEEDED" in upper:
            raise TranslationError("MyMemory query length limit exceeded")
        if (
            "MYMEMORY WARNING" in upper
            or data.get("quotaFinished") is True
            or str(data.get("responseStatus", "200")) == "429"
        ):
            raise RateLimitError("MyMemory daily translation limit reached")
        if str(data.get("responseStatus", "200")) != "200":
            raise TranslationError(f"MyMemory returned status {data.get('responseStatus')}")
        if not translated:
            raise TranslationError("MyMemory returned an empty translation")
        if source != target and translated.casefold() == text.strip().casefold():
            raise TranslationNotFoundError("MyMemory returned the source text unchanged")
        return translated

    def translate(self, text: str, direction: str) -> str:
        if direction == "en-hi":
            source, target = "en", "hi"
        else:
            source, target = "hi", "en"
        langpair = f"{source}|{target}"

        chunks = _chunk_text(text, self.MAX_CHUNK_CHARS)
        translated_chunks = [
            self._translate_chunk(chunk, langpair, source, target) for chunk in chunks
        ]
        return " ".join(translated_chunks)


def get_translator() -> TranslationProvider:
    return MyMemoryTranslator()


def _enrich_english_word(word: str) -> dict:
    """Best-effort dictionary enrichment from dictionaryapi.dev (no API key)."""
    result: dict = {"pronunciation": None, "part_of_speech": None, "example": None}
    if not re.fullmatch(r"[A-Za-z][A-Za-z'\-]*", word or ""):
        return result
    try:
        resp = httpx.get(f"https://api.dictionaryapi.dev/api/v2/entries/en/{word.lower()}", timeout=6)
        if resp.status_code != 200:
            return result
        data = resp.json()
        entry = data[0] if isinstance(data, list) and data else {}
        phonetic = entry.get("phonetic")
        for item in entry.get("phonetics", []) or []:
            if item.get("text") and not phonetic:
                phonetic = item["text"]
        meanings = entry.get("meanings", []) or []
        if meanings:
            result["part_of_speech"] = meanings[0].get("partOfSpeech")
            for meaning in meanings:
                for definition in meaning.get("definitions", []) or []:
                    if definition.get("example"):
                        result["example"] = definition["example"]
                        break
                if result["example"]:
                    break
            if not result["example"]:
                definitions = meanings[0].get("definitions", []) or []
                if definitions and definitions[0].get("definition"):
                    result["example"] = definitions[0]["definition"]
        result["pronunciation"] = phonetic
    except Exception:
        pass
    return result


# ---------------------------------------------------------------------------
# File-based cache (data/cache.json)
# ---------------------------------------------------------------------------

_lock = threading.Lock()
_cache: dict | None = None


def _load_cache() -> dict:
    if not CACHE_PATH.exists():
        return {}
    try:
        data = json.loads(CACHE_PATH.read_text(encoding="utf-8"))
        return data if isinstance(data, dict) else {}
    except Exception:
        return {}


def _save_cache(cache: dict) -> None:
    try:
        CACHE_PATH.parent.mkdir(parents=True, exist_ok=True)
        tmp = CACHE_PATH.with_suffix(".tmp")
        tmp.write_text(json.dumps(cache, ensure_ascii=False), encoding="utf-8")
        tmp.replace(CACHE_PATH)
    except Exception:
        pass


def _get_cache() -> dict:
    global _cache
    if _cache is None:
        _cache = _load_cache()
    return _cache


def cache_key(text: str, direction: str) -> str:
    return hashlib.sha256(f"{text}::{direction}".encode("utf-8")).hexdigest()


def translate_cached(text: str, direction: str, kind: str) -> dict:
    """Translate with cache. Returns {translation, pronunciation, part_of_speech, example, cached}."""
    key = cache_key(text, direction)
    cache = _get_cache()
    with _lock:
        hit = cache.get(key)
    if hit is not None:
        return {**hit, "cached": True}

    translation = get_translator().translate(text, direction)
    result: dict = {
        "translation": translation,
        "pronunciation": None,
        "part_of_speech": None,
        "example": None,
    }
    if kind == "word" and direction == "en-hi":
        result.update(_enrich_english_word(text.strip()))

    with _lock:
        cache = _get_cache()
        cache[key] = result
        _save_cache(cache)
    return {**result, "cached": False}


# ---------------------------------------------------------------------------
# Optional LLM helper (Anthropic or OpenAI)
# ---------------------------------------------------------------------------


def llm_configured() -> bool:
    key = os.getenv("LLM_API_KEY", "").strip()
    return bool(key) and not key.startswith("your-")


def llm_text(system: str, user: str, max_tokens: int = 800) -> str | None:
    """Call Anthropic or OpenAI. Returns None when no key is configured."""
    api_key = os.getenv("LLM_API_KEY", "").strip()
    if not api_key or api_key.startswith("your-"):
        return None
    provider = os.getenv("LLM_PROVIDER", "anthropic").strip().lower()

    try:
        if provider == "openai":
            model = os.getenv("LLM_MODEL", "gpt-4o-mini").strip() or "gpt-4o-mini"
            with httpx.Client(timeout=45) as client:
                resp = client.post(
                    "https://api.openai.com/v1/chat/completions",
                    headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
                    json={
                        "model": model,
                        "max_tokens": max_tokens,
                        "messages": [
                            {"role": "system", "content": system},
                            {"role": "user", "content": user},
                        ],
                    },
                )
                resp.raise_for_status()
                data = resp.json()
            return str(data["choices"][0]["message"]["content"]).strip()

        model = os.getenv("LLM_MODEL", "claude-3-5-haiku-latest").strip() or "claude-3-5-haiku-latest"
        with httpx.Client(timeout=45) as client:
            resp = client.post(
                "https://api.anthropic.com/v1/messages",
                headers={
                    "x-api-key": api_key,
                    "anthropic-version": "2023-06-01",
                    "content-type": "application/json",
                },
                json={
                    "model": model,
                    "max_tokens": max_tokens,
                    "system": system,
                    "messages": [{"role": "user", "content": user}],
                },
            )
            resp.raise_for_status()
            data = resp.json()
        parts = [block.get("text", "") for block in data.get("content", []) if block.get("type") == "text"]
        return "".join(parts).strip()
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"LLM provider error: {exc}") from exc


def parse_json_object(raw: str) -> dict:
    text = raw.strip()
    if text.startswith("```"):
        text = text.strip("`")
        if text[:4].lower() == "json":
            text = text[4:]
    text = text.strip()
    try:
        value = json.loads(text)
        return value if isinstance(value, dict) else {}
    except json.JSONDecodeError:
        match = re.search(r"\{.*\}", text, re.S)
        if match:
            try:
                value = json.loads(match.group(0))
                return value if isinstance(value, dict) else {}
            except json.JSONDecodeError:
                return {}
    return {}
