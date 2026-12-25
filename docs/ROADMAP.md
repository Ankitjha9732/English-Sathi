# Roadmap

## Done (v0.1 — local personal build)

- [x] Local-only architecture: FastAPI + SQLite + Next.js, no auth/cloud/Docker.
- [x] TXT and PDF upload with text extraction, 500-word TXT pagination, encrypted/scanned PDF errors.
- [x] Automatic book language detection and direction derivation (`en-hi` / `hi-en`).
- [x] Reader with page navigation, paragraph rendering, selection capture, 300 ms debounce, request cancellation.
- [x] Always-visible desktop translator sidebar + mobile bottom sheet.
- [x] Google Translate provider with SHA-256 file cache (`data/cache.json`) and `cached` flag.
- [x] Word enrichment (pronunciation, part of speech, example) via dictionaryapi.dev.
- [x] Save selection (with context) to vocabulary; vocabulary CRUD + status workflow + search/filter.
- [x] Flashcards with SRS (Again/Good/Easy) auto-created for each saved word.
- [x] Daily hub: deterministic word/sentence/prompt, 3-task completion, streak calculation.
- [x] Speaking practice: curated sentences, SpeechSynthesis playback, SpeechRecognition input with typing fallback, server-side word-match scoring and missing-word list.
- [x] Writing practice: prompt picker, word count, optional LLM feedback with graceful rule-based fallback, corrected text and suggestions.
- [x] Quiz: 5 MCQs from saved vocabulary with starter-word fallback, review screen, `new → learning` promotion.
- [x] Conversation roleplay: 6 scenarios, scripted fallback replies, optional LLM replies, end-of-session feedback.
- [x] Practice stats endpoint + snapshot on the Learn hub.
- [x] Offline-curated content module so the practice hub works without keys or internet.
- [x] TypeScript API client with typed models; Next.js build and typecheck green.
- [x] Docs rewritten to match implementation.

## Next ideas

### Reading
- [ ] In-reader search and jump-to-page input.
- [ ] Bookmarks / last-read position per book (localStorage or table).
- [ ] Keyboard shortcuts (←/→ pages, Esc clears selection).
- [ ] Optional highlighting of saved vocabulary words in the page text.
- [ ] Library sort/filter and book cover colours derived from titles.

### Translation
- [ ] Dedicated ad-hoc translator page using the existing `POST /translate/adhoc` endpoint.
- [ ] Sentence word breakdown (per-word chips with meanings) for sentence selections.
- [ ] Pluggable providers (LibreTranslate / MyMemory fallback) behind the existing `TranslationProvider` interface.
- [ ] Hindi TTS for translations via SpeechSynthesis `hi-IN`.
- [ ] Cache management (size display, clear button).

### Practice
- [ ] Browsing all flashcards, not only due ones; manual "reset schedule".
- [ ] Conversation session history list and resume.
- [ ] Additional quiz types (fill-in-the-blank, listening).
- [ ] Writing history with past drafts and scores.
- [ ] Speaking: per-word highlight diff against the target sentence.
- [ ] Weekly activity chart on the Learn hub.

### Platform
- [ ] Import/export backup (zip of `data/app.db`, `cache.json`, `books/`).
- [ ] Simple pytest suite for backend routes and SRS logic.
- [ ] Optional PWA/offline shell for the frontend.
- [ ] Small settings page for non-secret preferences.

## Explicitly out of scope

Multi-user accounts, cloud sync, Supabase/Postgres, JWT/RLS, Docker, deployment configuration, OCR for scanned PDFs, social or paid features.
