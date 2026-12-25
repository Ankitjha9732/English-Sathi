# Architecture

## Overview

```text
Browser (Next.js 14 App Router, port 3000)
   │  fetch JSON / FormData → http://localhost:8000
   ▼
FastAPI backend (port 8000, single process)
   ├── SQLite            data/app.db
   ├── Uploaded books    data/books/<uuid>.<ext>
   ├── Translation cache data/cache.json
   ├── Google Translate  (TRANSLATE_API_KEY)
   ├── dictionaryapi.dev (word enrichment, best-effort)
   └── LLM provider      (optional: Anthropic or OpenAI)
```

No auth layer, no user table. All data belongs to the local machine owner.

## Repository layout

```text
english-sathi/
├── backend/
│   ├── main.py            # FastAPI app, CORS, /health, loads .env, init_db(), includes routers
│   ├── db.py              # paths, SCHEMA, utc_now(), init_db(), get_db() dependency
│   ├── models.py          # Pydantic v2 request models
│   ├── extractor.py       # TXT + PDF text extraction (PyMuPDF)
│   ├── translator.py      # language detection, Google Translate provider, cache, LLM helper
│   ├── content.py         # curated offline content (daily word/sentence/prompts, speaking lines, quiz fallbacks, scenarios)
│   ├── routes/
│   │   ├── books.py       # upload/list/get/page/delete
│   │   ├── translate.py   # /translate (book-scoped), /translate/adhoc
│   │   ├── vocabulary.py  # CRUD + status
│   │   ├── flashcards.py  # due queue + SRS review
│   │   ├── learn.py       # daily hub, speaking, writing, quiz, conversation
│   │   └── practice.py    # /practice/stats
│   ├── requirements.txt
│   ├── .env               # local config (ignored)  ·  .env.example template
│   └── .venv/             # local virtualenv (ignored)
├── frontend/
│   ├── app/
│   │   ├── layout.tsx     # fonts + Navbar + QueryClientProvider
│   │   ├── page.tsx       # redirects to /library
│   │   ├── globals.css    # Tailwind layers + shared component classes
│   │   ├── library/page.tsx
│   │   ├── reader/[bookId]/page.tsx
│   │   ├── vocabulary/page.tsx
│   │   └── learn/{page,speaking,writing,flashcards,quiz,conversation}/page.tsx
│   ├── components/
│   │   ├── Navbar.tsx     # Library / Vocabulary / Learn
│   │   ├── Reader.tsx     # toolbar, page content, selection capture, bottom nav, mobile sheet
│   │   ├── Sidebar.tsx    # translator panel + save-to-vocabulary
│   │   └── Flashcard.tsx  # flip card + Again/Good/Easy
│   ├── lib/
│   │   ├── api.ts         # API_URL, ApiError, request<T>(), types, all endpoint functions
│   │   ├── utils.ts       # formatDate, cn, languageLabel
│   │   └── speech.ts      # speak() wrapper around SpeechSynthesis
│   ├── tailwind.config.ts # palette + fonts
│   ├── .env.local         # NEXT_PUBLIC_API_URL=http://localhost:8000
│   └── package.json       # dev / build / start / typecheck
├── data/
│   ├── books/             # uploaded files (gitignored)
│   ├── app.db             # SQLite (gitignored, created on startup)
│   └── cache.json         # translation cache (gitignored, created on first save)
├── docs/
└── README.md
```

## Key design decisions

### 1. Direction from the book, never from the user
`books.language` is detected once at upload (`en` or `hi`). The reader's sidebar and `/translate` derive direction as `en-hi` when the book is English, otherwise `hi-en`. The ad-hoc endpoint supports `auto` detection (Devanagari range check first, then `langdetect`).

### 2. Selection → translation pipeline
1. `Reader` listens to `document`'s `selectionchange`. Only non-collapsed selections whose anchor is inside the page content are considered.
2. Selection text is whitespace-normalized and clipped to 1000 chars. Classification: contains whitespace → `sentence`, else `word`.
3. An excerpt (about ±80 chars around the selection) is built from the page text as vocabulary context.
4. `Sidebar` debounces the selection by 300 ms, then queries TanStack Query with key `["translate", bookId, direction, type, text]`. Changing the selection changes the key; the previous query is aborted via `AbortSignal`; stale data for another key is never shown.
5. Results are cached for the session (`staleTime: Infinity`) and on the server in `data/cache.json` keyed by `sha256("{text}::{direction}")`. Cache hits return `cached: true`.

### 3. Graceful degradation
- No `TRANSLATE_API_KEY` → `/translate` returns `503` with a setup message; the sidebar displays it.
- `dictionaryapi.dev` failure → word enrichment fields are simply `null`.
- No `LLM_API_KEY` → writing uses a deterministic rule-based checker; conversation uses scripted per-scenario replies. Responses include `source: "rules"` / `uses_llm: false` so the UI can be honest about it.
- LLM provider errors during conversation are caught and fall back to the scripted reply; during writing checks they fall back to rule-based feedback.

### 4. Offline-first practice content
Daily word/sentence/prompts, speaking sentences, writing prompts, quiz starter words and conversation scenarios all live in `backend/content.py`. Daily items are chosen deterministically from the date (`date.toordinal() % len(list)`), so they are stable for the whole day and need no database seeding.

### 5. Persistence
Single SQLite file with `PRAGMA foreign_keys = ON` per connection, `sqlite3.Row` rows, and short-lived connections via the `get_db()` dependency (threadpool-safe with `check_same_thread=False`, acceptable for a single local user). Tables are created with `CREATE TABLE IF NOT EXISTS` on startup — no migration framework.

### 6. Frontend state
- Server state: TanStack Query (keys: `books`, `book`, `page`, `translate`, `vocabulary`, `flashcards-due`, `daily`, `practice-stats`, `speaking-sentences`, `writing-prompts`, `conversation-scenarios`).
- Local UI state: plain React `useState` (no global store).
- No shadcn/ui — a handful of shared classes (`.btn-primary`, `.btn-secondary`, `.btn-ghost`, `.btn-danger`, `.card`, `.input`, `.chip`, `.label`) are defined in `globals.css` via `@apply`.

### 7. Styling
Tailwind with a small custom palette (see UI_UX.md). Fonts loaded with `next/font/google`: Inter (UI), Lora (reader serif), Noto Sans Devanagari (Hindi text).

### 8. API client conventions
`frontend/lib/api.ts` centralizes `API_URL`, a typed `request<T>()` helper that converts non-2xx responses (FastAPI `{"detail": ...}` objects or plain string details) into `ApiError`, plus every request/response TypeScript type.
