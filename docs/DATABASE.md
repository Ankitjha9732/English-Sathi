# Database

SQLite file at `data/app.db`, auto-created on backend startup by `init_db()` in `backend/db.py`. All timestamp defaults use SQLite `CURRENT_TIMESTAMP` (UTC `YYYY-MM-DD HH:MM:SS`); application-written timestamps use `utc_now()` (`datetime.now(timezone.utc).isoformat(timespec="microseconds")`), which sorts consistently for due-time comparisons.

Connections set `PRAGMA foreign_keys = ON`.

## Schema

### `books`
| Column | Type | Notes |
|---|---|---|
| `id` | INTEGER PK AUTOINCREMENT | |
| `title` | TEXT NOT NULL | file stem |
| `language` | TEXT NOT NULL | `en` or `hi`, detected from first pages |
| `file_path` | TEXT NOT NULL | stored filename under `data/books/` |
| `file_type` | TEXT NOT NULL | `txt` or `pdf` |
| `page_count` | INTEGER DEFAULT 0 | |
| `created_at` | TIMESTAMP DEFAULT CURRENT_TIMESTAMP | |

### `book_pages`
| Column | Type | Notes |
|---|---|---|
| `id` | INTEGER PK AUTOINCREMENT | |
| `book_id` | INTEGER NOT NULL | FK → `books(id)` ON DELETE CASCADE |
| `page_number` | INTEGER NOT NULL | 1-based |
| `content` | TEXT NOT NULL | extracted text |

Index: `idx_pages_book(book_id, page_number)`.

TXT books are chunked at roughly 500 words per page; PDFs keep one row per PDF page (empty pages are allowed and shown as "This page has no text.").

### `vocabulary`
| Column | Type | Notes |
|---|---|---|
| `id` | INTEGER PK AUTOINCREMENT | |
| `book_id` | INTEGER NULL | no FK constraint; set to NULL when the book is deleted |
| `word` | TEXT NOT NULL | selected word or sentence |
| `translation` | TEXT NOT NULL | |
| `direction` | TEXT NOT NULL | `en-hi` or `hi-en` |
| `context` | TEXT NULL | excerpt around the selection |
| `status` | TEXT DEFAULT 'new' | `new` \| `learning` \| `known` |
| `created_at` | TIMESTAMP DEFAULT CURRENT_TIMESTAMP | |

### `flashcards`
| Column | Type | Notes |
|---|---|---|
| `id` | INTEGER PK AUTOINCREMENT | created automatically with each vocabulary item |
| `vocabulary_id` | INTEGER NOT NULL | FK → `vocabulary(id)` ON DELETE CASCADE |
| `due_at` | TIMESTAMP DEFAULT CURRENT_TIMESTAMP | UTC ISO string after first review |
| `interval_days` | INTEGER DEFAULT 1 | |
| `ease` | REAL DEFAULT 2.5 | minimum 1.3 |
| `repetitions` | INTEGER DEFAULT 0 | |
| `last_reviewed_at` | TIMESTAMP NULL | |

Index: `idx_flashcards_due(due_at)`.

### `practice_sessions`
| Column | Type | Notes |
|---|---|---|
| `id` | INTEGER PK AUTOINCREMENT | |
| `type` | TEXT NOT NULL | `speaking`, `writing`, `quiz`, `conversation`, plus bookkeeping rows `flashcard`, `daily`, `quiz_pending` |
| `score` | REAL NULL | 0–100 scale for scored sessions; NULL for bookkeeping rows |
| `payload` | TEXT NULL | JSON details (see below) |
| `created_at` | TIMESTAMP DEFAULT CURRENT_TIMESTAMP | |

Payloads:
- `speaking`: `{ target_sentence, transcript }`
- `writing`: `{ prompt, words }`
- `quiz`: `{ correct, total }`
- `conversation`: `{ scenario, messages: [{role, content}], ended, result? }`
- `flashcard`: `{ flashcard_id, rating }`
- `daily`: `{ task, date }`
- `quiz_pending`: `{ questions: [{ vocab_id, word, translation, direction, prompt, options, answer_index }] }` — the newest pending row is graded and deleted on submit.

### `daily_progress`
| Column | Type | Notes |
|---|---|---|
| `date` | TEXT PK | local server date `YYYY-MM-DD` |
| `tasks_done` | INTEGER DEFAULT 0 | 0–3 |
| `streak_days` | INTEGER DEFAULT 0 | streak as of this date |
| `daily_word_done` | INTEGER DEFAULT 0 | |
| `daily_sentence_done` | INTEGER DEFAULT 0 | |
| `daily_prompt_done` | INTEGER DEFAULT 0 | |

## Spaced repetition rules

On `POST /flashcards/{id}/review` with `rating`:

| Rating | Due | Interval | Ease | Repetitions |
|---|---|---|---|---|
| `again` | now + 10 minutes | unchanged | `max(1.3, ease − 0.2)` | 0 |
| `good` | now + interval days | `max(1, interval × 2)` | unchanged | +1 |
| `easy` | now + interval days | `max(1, round(interval × 2.5))` | `ease + 0.15` | +1 |

`GET /flashcards/due` returns up to 20 cards joined with vocabulary where `due_at <= now`, ordered by `due_at` ascending.

## Streak calculation

A day counts as complete when all three task flags are set. The streak is the number of consecutive complete days ending today (or ending yesterday when today is still incomplete). If neither today nor yesterday is complete, the streak is 0. `streak_days` is stored on each `daily_progress` row but always recomputed from history on completion.

## Reset / backup

- Reset everything: stop the backend, delete `data/app.db`, `data/cache.json` and files under `data/books/`.
- Backup: copy `data/app.db`, `data/cache.json` and the `data/books/` folder while the backend is stopped (or use SQLite's backup tools).
