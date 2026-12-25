# English Sathi — Documentation

English Sathi is a **personal, local-only** English ↔ Hindi learning app. It combines a book reader with an always-visible translation sidebar and a communication practice hub (daily plan, speaking, writing, flashcards, quiz, conversation roleplay).

No authentication, no cloud services, no multi-user support — everything runs on `localhost` against SQLite and local files.

> Note: These docs were rewritten to match the shipped local-only implementation. The earlier multi-user design (Supabase/Postgres, auth, RLS, Docker, deployment) was intentionally dropped.

## Docs

- [PRD](PRD.md) — product requirements, goals, non-goals, user flows
- [Architecture](ARCHITECTURE.md) — stack, folder structure, key design decisions
- [Database](DATABASE.md) — SQLite schema, SRS algorithm, daily progress, reset notes
- [API](API.md) — every endpoint with request/response shapes
- [Features](FEATURES.md) — what each screen does, including offline fallbacks
- [UI/UX](UI_UX.md) — design tokens, typography, layouts, responsive behaviour
- [Roadmap](ROADMAP.md) — what is done and ideas for later
- [Setup](SETUP.md) — install, configure, run, troubleshoot

## Quick facts

| Layer | Technology |
|---|---|
| Frontend | Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, TanStack Query v5 |
| Backend | FastAPI, Pydantic v2, Uvicorn (Python 3.13 tested) |
| Database | SQLite at `data/app.db` |
| File storage | `data/books/` for uploaded TXT/PDF files |
| Translation | Google Cloud Translation (Basic v2) + file cache at `data/cache.json` |
| Word enrichment | dictionaryapi.dev (free, best-effort, English words only) |
| Writing / Conversation AI | Optional Anthropic or OpenAI via `LLM_API_KEY`; rule-based / scripted fallbacks otherwise |
| PDF parsing | PyMuPDF (`pymupdf`) |
| Language detection | `langdetect` + Devanagari range check |
| Speech | Browser Web Speech API (SpeechSynthesis for playback, SpeechRecognition where supported) |

See the root [README](../README.md) for quick start commands.
