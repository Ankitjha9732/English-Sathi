# API Reference

Base URL: `http://localhost:8000`

- All request/response bodies are JSON unless noted (upload uses `multipart/form-data`).
- Errors use FastAPI's default shape: `{ "detail": "Human readable message" }` with an appropriate status code (400, 404, 413, 422, 502, 503). Pydantic validation errors return `detail` as a list of `{ loc, msg, type }`.
- No authentication headers are needed.
- Interactive docs: `http://localhost:8000/docs`.

## Health

### `GET /health`
→ `200 { "status": "ok" }`

---

## Books

### `POST /books/upload`
Multipart form with field `file` (`.txt` or `.pdf`, max 100 MB).

Success `200`:
```json
{ "id": 1, "title": "story", "language": "en", "page_count": 4 }
```

Errors:
- `400` unsupported extension or empty file
- `413` file larger than 100 MB
- `422` extraction problems: "Could not read this PDF", "This PDF is password protected", "This PDF has no selectable text (scanned PDFs are not supported)", "The file is empty", "Unsupported file type"

### `GET /books`
→ `200` array, newest first:
```json
[{ "id": 1, "title": "story", "language": "en", "page_count": 4, "created_at": "2026-12-24 10:00:00" }]
```

### `GET /books/{book_id}`
→ same object as list item, or `404`.

### `GET /books/{book_id}/pages/{page_number}`
1-based page number.
→ `200 { "page_number": 1, "content": "..." }` or `404`.

### `DELETE /books/{book_id}`
Removes the DB row (cascades pages), deletes the stored file, and sets `vocabulary.book_id = NULL` for words saved from this book.
→ `200 { "ok": true }` or `404`.

---

## Translation

Response shape for both endpoints:

```json
{
  "source_text": "serendipity",
  "direction": "en-hi",
  "translation": "…",
  "pronunciation": "ser-uhn-DIP-i-tee",
  "part_of_speech": "noun",
  "example": "Finding the book was pure serendipity.",
  "cached": false
}
```

`pronunciation`, `part_of_speech` and `example` are only populated for English words translated `en-hi` (best-effort via dictionaryapi.dev) and may be `null`.

### `POST /translate`
Book-scoped translation; direction is derived from the book's language (never sent by the client).

Request:
```json
{ "book_id": 1, "text": "serendipity", "type": "word" }
```
- `text`: 1–1000 chars
- `type`: `"word"` | `"sentence"`

Errors: `404` book not found; `503` `TRANSLATE_API_KEY` missing/placeholder; `502` provider error.

### `POST /translate/adhoc`
Free-form translation not tied to a book.

Request:
```json
{ "text": "good morning", "direction": "auto" }
```
- `direction`: `"auto"` (default) | `"en-hi"` | `"hi-en"`; `auto` checks for Devanagari first, then `langdetect`.

Cache key for both: `sha256("{text}::{direction}")`, stored in `data/cache.json`. Repeated lookups return `"cached": true` without calling the provider.

---

## Vocabulary

### `POST /vocabulary` → `201`
Request:
```json
{ "word": "confident", "translation": "आत्मविश्वासी", "direction": "en-hi", "book_id": 1, "context": "…excerpt…" }
```
- `word` 1–1000 chars, `translation` 1–2000 chars, `direction`: `"en-hi"` | `"hi-en"`, `book_id` optional, `context` optional (≤2000).
- Creates a vocabulary row **and** a linked flashcard due immediately.

Response:
```json
{ "id": 5, "status": "new", "flashcard_id": 5 }
```

### `GET /vocabulary`
Query params (optional): `status=new|learning|known`, `q=<search>` (matches word or translation).
→ `200` array, newest first:
```json
[{ "id": 5, "book_id": 1, "word": "confident", "translation": "आत्मविश्वासी", "direction": "en-hi", "context": "…", "status": "new", "created_at": "2026-12-24 10:05:00" }]
```

### `PATCH /vocabulary/{vocab_id}`
Request: `{ "status": "learning" }` (`new` | `learning` | `known`)
→ `200 { "id": 5, "status": "learning" }` or `404`.

### `DELETE /vocabulary/{vocab_id}`
Also deletes the linked flashcard (cascade).
→ `200 { "ok": true }` or `404`.

---

## Flashcards

### `GET /flashcards/due`
Cards with `due_at <= now`, max 20, earliest due first:
```json
[{ "id": 5, "due_at": "2026-12-24T10:20:00.000000+00:00", "word": "confident", "translation": "आत्मविश्वासी", "direction": "en-hi", "context": "…" }]
```

### `POST /flashcards/{card_id}/review`
Request: `{ "rating": "again" | "good" | "easy" }`

→ `200`:
```json
{ "next_due_at": "2026-12-26T10:20:00.000000+00:00", "interval_days": 2 }
```
Also inserts a `practice_sessions` row with `type = "flashcard"`. See DATABASE.md for the SRS rules. `404` if the card does not exist.

---

## Learn

### `GET /learn/daily`
```json
{
  "date": "2026-12-24",
  "word": {
    "word": "patient",
    "translation": "धैर्यवान",
    "pronunciation": "PAY-shunt",
    "part_of_speech": "adjective",
    "example": "Be patient with yourself while learning.",
    "example_hi": "सीखते समय खुद के साथ धैर्यवान रहें।"
  },
  "sentence": { "english": "…", "hindi": "…" },
  "prompt": { "kind": "writing", "prompt": "…", "hint": "…" },
  "done": { "word": false, "sentence": false, "prompt": false },
  "tasks_done": 0,
  "streak_days": 2,
  "all_done": false
}
```
Content is deterministic per local date. `prompt.kind` is `"writing"` or `"speaking"`.

### `POST /learn/daily/complete`
Request: `{ "task": "word" | "sentence" | "prompt" }`
Idempotent. Marks the task, recomputes `tasks_done` and streak, logs a `practice_sessions` row (`type = "daily"`), and returns the same payload as `GET /learn/daily`.

### `GET /learn/speaking/sentences`
→ `200 [{ "english": "…", "hindi": "…" }, …]` (12 lines)

### `POST /learn/speaking/attempt`
Request:
```json
{ "target_sentence": "Good morning, how are you doing today?", "transcript": "good morning how are you today", "score": 0.5 }
```
`score` is required by the schema (0–1) for client compatibility, but the server **recomputes** the score from the transcript.

Server logic: lowercase alphanumeric word tokens; `difflib.SequenceMatcher` ratio over token lists; missing words = multiset difference in target order.

Response:
```json
{
  "score": 0.923,
  "score_percent": 92.3,
  "feedback": "Excellent! That was very close to the target sentence.",
  "missing_words": ["doing"],
  "matched_words": 6,
  "total_words": 7
}
```
Records a `speaking` session (score on 0–100 scale). Feedback thresholds: ≥0.9 excellent, ≥0.75 good, ≥0.5 nice attempt, else keep trying.

### `GET /learn/writing/prompts`
→ `200 [{ "prompt": "…", "hint": "…" }, …]` (8 prompts)

### `POST /learn/writing/check`
Request: `{ "prompt": "…", "text": "…" }` (prompt ≤500 chars, text ≤5000 chars)

If `LLM_API_KEY` is configured, asks the LLM for JSON feedback (`corrected`, `feedback`, `score` 0–10, `suggestions`). On missing key, provider error, or unparseable output, falls back to the rule-based checker (capital letters, pronoun "I", ending punctuation, length, spacing, run-on sentences, autofix).

Response:
```json
{
  "corrected": "I wake up at 6 am. I drink tea and go to work.",
  "feedback": "Good effort! Here are a few things to improve.",
  "score": 5.5,
  "suggestions": ["Always capitalize the pronoun 'I'."],
  "source": "rules",
  "score_percent": 55.0
}
```
Records a `writing` session (0–100 scale).

### `GET /learn/quiz/start?count=5`
`count` 1–10 (default 5). Uses up to 50 saved vocabulary items; if fewer than 4 exist, uses starter words from `content.py` (`source: "starter"`). Each question has one correct option plus up to 3 distractors, shuffled. The pending quiz (with answer key) is stored in `practice_sessions` (`type = "quiz_pending"`).

Response:
```json
{
  "source": "vocabulary",
  "total": 5,
  "questions": [{ "index": 0, "prompt": "What does \"curious\" mean?", "options": ["जिज्ञासु", "…", "…", "…"] }]
}
```
For `hi-en` vocabulary items the prompt is `Which English word means "<translation>"?`.

### `POST /learn/quiz/submit`
Request: `{ "answers": [1, 0, 2, 3, 1] }` — selected option indexes in question order. Missing/short answers count as unanswered. Grades against the newest pending quiz and deletes it.

Correct answers for `new` vocabulary items promote them to `learning`.

Response:
```json
{
  "score": 75.0,
  "correct": 3,
  "total": 4,
  "results": [
    {
      "prompt": "What does \"curious\" mean?",
      "word": "curious",
      "translation": "जिज्ञासु",
      "your_answer": "जिज्ञासु",
      "correct_answer": "जिज्ञासु",
      "is_correct": true
    }
  ]
}
```
Errors: `404` "No active quiz. Start a new quiz first." Records a `quiz` session (0–100).

### `GET /learn/conversation/scenarios`
→ `200`:
```json
[{ "id": "cafe", "title": "Ordering at a Café", "description": "Order a drink and a snack politely." }]
```
Six scenarios: `cafe`, `interview`, `directions`, `shopping`, `doctor`, `smalltalk`.

### `POST /learn/conversation/start`
Request: `{ "scenario": "cafe" }`

Response:
```json
{ "session_id": 12, "scenario": "cafe", "title": "Ordering at a Café", "reply": "Welcome to Chai Point Café! What would you like to order today?", "uses_llm": false }
```
Creates a `conversation` session with the opening line already stored. `404` for unknown scenario.

### `POST /learn/conversation/message`
Request: `{ "session_id": 12, "message": "I would like a cup of tea please." }`

Response: `{ "session_id": 12, "reply": "Great choice! Would you like it hot or cold?" }`

With `LLM_API_KEY`, the last 16 messages are sent to the LLM with the scenario's coaching instructions (simple English, one follow-up question, inline `(Correction: …)` notes). Provider failures silently fall back to the next scripted line. Errors: `404` missing session, `400` "This conversation has already ended."

### `POST /learn/conversation/end`
Request: `{ "session_id": 12 }`

Produces a result (LLM JSON if configured and usable, otherwise rule-based) and stores it in the session payload along with `score`. Calling again returns the stored result.

Response:
```json
{
  "score": 6.5,
  "score_percent": 65.0,
  "feedback": "Good job! You completed 1 turn and wrote about 8 words per reply on average.",
  "strengths": ["You kept the conversation going in English.", "You wrote complete, readable sentences."],
  "improvements": ["Ask a question back to keep the conversation natural."],
  "turns": 1
}
```

---

## Practice

### `GET /practice/stats`
Only scored session types (`speaking`, `writing`, `quiz`, `conversation`) are counted.

```json
{
  "total_sessions": 4,
  "by_type": {
    "speaking": { "count": 1, "avg_score": 92.3 },
    "writing": { "count": 1, "avg_score": 55.0 },
    "quiz": { "count": 1, "avg_score": 75.0 },
    "conversation": { "count": 1, "avg_score": 65.0 }
  },
  "recent": [{ "id": 21, "type": "conversation", "score": 65.0, "created_at": "2026-12-24 10:30:00" }]
}
```
`recent` lists the latest 10 scored sessions.
