# Product Requirements Document (PRD)

## Problem

Hindi-speaking learners who read English books constantly break flow to look up words in a separate translator or dictionary. Separately, they get little structured practice producing English (speaking, writing, conversation) tied to what they read.

## Product

English Sathi is a **single-user, run-it-yourself** web app with two pillars:

1. **Reader + always-visible translator** — read an English or Hindi book; select any word or sentence; see the translation immediately in a sidebar that never leaves the screen. Word lookups include pronunciation, part of speech and an example sentence. Anything can be saved to vocabulary.
2. **Communication practice** — a daily hub (word, sentence, prompt + streak), speaking drills with word-match scoring, writing checks with corrections, spaced-repetition flashcards generated from saved vocabulary, a multiple-choice quiz, and roleplay conversations in real-life scenarios.

## Goals

- Understand any selected word or sentence in one gesture while reading, without leaving the page.
- Automatic translation direction based on the book's language (English book → Hindi; Hindi book → English). The user never picks a direction manually.
- Turn lookups into lasting vocabulary via one click and spaced-repetition review.
- Give daily, low-friction output practice (speak, write, converse) with immediate, gentle feedback.
- Work fully offline for everything except live translation and optional LLM feedback (which have clear fallbacks).

## Non-goals

- No accounts, login, multi-user support, or sync between devices.
- No cloud database, no Supabase, no Postgres, no RLS, no Docker, no deployment configuration.
- No social features, payments, or gamification beyond a lightweight streak.
- No scanned-PDF OCR (scanned PDFs are rejected with a clear message).

## User

One person running the app locally on their own machine (Windows, macOS or Linux), using Chrome or Edge for the speaking feature.

## Core flows

### Flow 1 — Read & translate
1. User uploads a `.txt` or text-based `.pdf` (English or Hindi) from `/library`.
2. App extracts text into pages (TXT chunked at ~500 words/page; PDF one page per PDF page).
3. Language of the first pages is auto-detected and stored on the book.
4. User opens the reader; sidebar shows the target direction (e.g. `English → हिंदी`).
5. User highlights a word or sentence. After a 300 ms debounce the translation appears in the right sidebar with phonetics/part of speech/example for words.
6. User clicks **Save to vocabulary** — a vocabulary item and a due flashcard are created, with the sentence around the selection kept as context.
7. Re-translating the same text/direction returns from cache instantly (no API call).

### Flow 2 — Daily practice
1. `/learn` shows today's word, sentence and prompt, plus progress (x of 3 done) and streak.
2. Completing all three extends the streak; a missed day resets it.

### Flow 3 — Communication practice
- **Speaking:** pick a sentence, listen, speak into the mic (SpeechRecognition) or type what you said; server scores word overlap against the target and lists missing words.
- **Writing:** choose a prompt, write an answer, get a score /10, corrected text and suggestions (LLM if configured, rule-based otherwise).
- **Flashcards:** review due cards, flip, rate Again / Good / Easy; schedule updates per SRS rules.
- **Quiz:** 5 MCQs built from saved vocabulary (starter words if fewer than 4 saved).
- **Conversation:** choose one of 6 scenarios and chat; scripted replies by default, AI replies with `LLM_API_KEY`; ending the chat returns a score and feedback.

## Success criteria

- Selecting text in the reader reliably shows the translation for the correct direction within about a second (excluding provider latency).
- Saving a word produces a vocabulary row that appears in `/vocabulary` and in due flashcards.
- All practice endpoints succeed with no API keys configured (translation excepted — it requires `TRANSLATE_API_KEY` and shows a clear setup message when missing).
- App runs locally with two commands (backend + frontend) and zero external infrastructure.
