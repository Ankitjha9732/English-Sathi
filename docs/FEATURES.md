# Features

## 1. Library (`/library`)

- Upload `.txt` or text-based `.pdf` (English or Hindi), max 100 MB, one click ("Upload book" opens the file picker; upload starts immediately).
- Server extracts pages, auto-detects language, stores the file under `data/books/` and the text in SQLite.
- Book cards show title, language badge, page count, added date, **Read** and **Delete** (with confirmation).
- Deleting a book removes its pages and file but keeps saved vocabulary (its `book_id` becomes null).
- Empty, loading, upload-error and load-error states with retry.

## 2. Reader + Translator sidebar (`/reader/[bookId]`)

- Top toolbar: back link, book title, automatic direction label (`English → हिंदी` or `हिंदी → English`), and a **Translate** button on mobile.
- Page content rendered in Lora serif 18px / 1.7 line-height, preserving paragraphs and whitespace.
- Selection capture via `selectionchange`: any word or sentence highlighted inside the page content becomes the active selection. Non-collapsed selections elsewhere (e.g. in the sidebar) are ignored, so the last translation stays visible.
- **Sidebar (desktop):** always visible, 30% width, min 320px / max 460px, docked right.
  - Empty state explains how to select text.
  - Shows the selected word/sentence, a loading skeleton during the 300 ms debounce and fetch, then the translation.
  - Words (en→hi) also show pronunciation, part of speech chip, example sentence, and a `cached` chip when served from cache.
  - **Save to vocabulary** creates a vocabulary item + flashcard with the surrounding text as context; button switches to "Saved to vocabulary".
  - Translation errors (e.g. missing API key) are shown inline in the panel.
- **Sidebar (mobile/tablet < 1024px):** bottom sheet (65vh, rounded top, dimmed backdrop) that opens automatically when text is selected; can be reopened with the **Translate** button and closed via backdrop or ×.
- Bottom navigation: **Previous** / **Next** buttons with "Page X of Y" and disabled bounds. Changing page clears the selection. Empty pages show "This page has no text."
- Changing page, navigating away, or selecting different text automatically cancels/ignores in-flight translation requests.

## 3. Vocabulary (`/vocabulary`)

- Filter tabs: All / New / Learning / Known with live counts.
- Client-side search across word and translation.
- Each item shows word, direction chip (`EN → HI` / `HI → EN`), status chip, translation (Devanagari font where relevant), saved context excerpt (2 lines max), created date.
- Inline status select (`new` / `learning` / `known`) → `PATCH`.
- Delete with confirmation → also removes its flashcard.
- Empty state links back to the library.

## 4. Learn hub (`/learn`)

- **Today's plan** card: "x of 3 done", three-segment progress, streak chip, "All done" banner.
  - **Word of the day:** word, pronunciation, part of speech, Hindi meaning, example; **Listen** (SpeechSynthesis), **Save word** (creates a vocabulary item), **Mark as done**.
  - **Sentence of the day:** English + Hindi, **Listen**, **Mark as done**.
  - **Practice prompt:** kind chip (Writing/Speaking), prompt, hint, link to the matching coach page with `?prompt=`, **Mark as done**.
- **Practice** grid linking to Speaking, Writing, Flashcards (shows due count), Quiz, Conversation.
- **Practice snapshot** (when any scored sessions exist): total sessions and per-type count + average score.

## 5. Speaking practice (`/learn/speaking`)

- 12 curated sentences with Hindi translations; Listen (speech synthesis), Next, Shuffle; counter "Sentence N of 12".
- If opened with `?prompt=…` (from the daily prompt), shows a banner with the prompt and a **Mark done** button.
- Input: browser SpeechRecognition (Chrome/Edge) with live interim transcript, or type in the textarea where voice isn't supported or mic permission is denied. Errors are explained inline.
- **Check my speaking** compares your words with the target sentence on the server: percent score, progress bar, "x of y words matched" and missing-word chips.
- A successful attempt silently completes the daily `prompt` task and refreshes practice stats. **Try again** clears the attempt for the same sentence.

## 6. Writing practice (`/learn/writing`)

- Prompt dropdown (8 curated prompts with hints); a `?prompt=` parameter (e.g. daily prompt) is added as an option automatically.
- Textarea with live word count. **Check my writing** sends prompt + text.
- Result card: score /10 with bar, feedback, suggestions list, corrected "Suggested version", badge showing "AI coach feedback" vs "Instant feedback" (`source: "llm" | "rules"`).
- A successful check completes the daily `prompt` task. **Write another** clears the draft.
- Fallback rule-based checker auto-fixes capitals, standalone "i", spacing before punctuation and missing final punctuation; suggests improvements for short, unpunctuated or run-on writing.

## 7. Flashcards (`/learn/flashcards`)

- Loads due cards into a session snapshot; progress "Card X of Y" and bar.
- Card flips on click/Enter/Space: front side is the word for `en-hi` cards (Hindi for `hi-en`), with context; back side shows the answer.
- After revealing, rate **Again** (10 min), **Good** (longer interval), **Easy** (longest interval).
- End-of-session summary: reviewed count and Again/Good/Easy breakdown, **Check for more due cards**, back to Learn.
- Empty state when nothing is due, with **Go to library** and **Check again**.
- Reviewing refreshes vocabulary, due queue and practice stats.

## 8. Quiz (`/learn/quiz`)

- Start screen explaining the 5-question format and the starter-word fallback.
- Questions are generated from saved vocabulary (or starter words if fewer than 4 saved); banner notes when starter words are used.
- One question at a time: progress bar, lettered options (A–D), selection persists when navigating **Back**, **Next question**, and **Submit answers** on the last question.
- Results: percent score with color-coded bar, correct count, per-question review showing your answer and the correct answer when wrong, **Play again**.
- Correct answers promote `new` vocabulary items to `learning`; stats are refreshed on submit.

## 9. Conversation roleplay (`/learn/conversation`)

- Six scenarios: café ordering, job interview, asking directions, shopping, visiting a doctor, small talk.
- Chat view: assistant bubbles left, user bubbles right, "Coach is typing…" while waiting, auto-scroll, Enter-to-send input.
- Scripted replies cycle per scenario when no LLM key is configured (an inline note explains "Offline coach mode"); with `LLM_API_KEY`, replies are generated in-character with gentle inline corrections.
- **End conversation** produces: score /10, reply count, overall feedback, "What went well" and "Next steps" lists. **Practice again** restarts the same scenario; **Choose another scenario** returns to the picker.
- If a message fails to send, the optimistic bubble is removed and the text is restored to the input for retry.

## Cross-cutting

- Navbar: Library / Vocabulary / Learn with active highlighting; brand links home.
- All fetch failures render readable error boxes with **Try again** where useful.
- Everything except live translation, word enrichment and optional LLM feedback works with no internet connection.
- Speaking recognition requires Chrome or Edge; typing the transcript is always available as a fallback.
