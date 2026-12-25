# UI / UX

## Design tokens

| Token | Hex | Usage |
|---|---|---|
| `bg` | `#FAF9F6` | page background (warm ivory) |
| `surface` | `#FFFFFF` | cards, navbar, sidebar, sheets |
| `ink` | `#1F2937` | primary text |
| `muted` | `#6B7280` | secondary text, labels, placeholders |
| `accent` | `#6366F1` | primary actions, active nav, focus rings, progress bars |
| `success` | `#10B981` | completed states, "known", positive results |
| `warning` | `#F59E0B` | streak chip, "learning" status, due-count badges |
| `danger` | `#EF4444` | errors, destructive actions, "again", missing words |
| `line` | `#E5E7EB` | borders and dividers |

Tailwind theme extends these as `bg`, `surface`, `ink`, `muted`, `accent`, `success`, `warning`, `danger`, `line`. Selection highlight is `#C7D2FE`.

Shared component classes (`app/globals.css`): `.btn-primary`, `.btn-secondary`, `.btn-ghost`, `.btn-danger`, `.card`, `.input`, `.chip`, `.label`. No UI kit dependency — plain Tailwind + these primitives.

## Typography

- **Inter** — all UI text (`font-sans`).
- **Lora** — reader page content (`font-serif`, 18px, line-height 1.7) and word-of-the-day display.
- **Noto Sans Devanagari** — Hindi text (`font-hindi`) for translations, Hindi words and prompts.

Loaded through `next/font/google` with CSS variables `--font-inter`, `--font-lora`, `--font-noto`; swap display.

## Layout shell

- Sticky top navbar, height 56px (`h-14`), translucent white with blur, bottom border.
- Brand mark: rounded accent square with "ES", name "English Sathi", tagline "Read · Translate · Speak" (hidden on small screens).
- Nav links: Library, Vocabulary, Learn. Active link gets accent text on a 10% accent pill.
- Content pages use a centered container (`max-w-6xl` library/learn, `max-w-4xl` vocabulary/conversation picker, `max-w-3xl` speaking/writing, `max-w-2xl` quiz/reader column).

## Reader layout

Desktop (≥1024px):
```text
┌──────────── toolbar (back, title, direction) ────────────┬──────────────┐
│                                                          │  Translator  │
│   centered text column (max-w-2xl), scrollable           │  (30% width, │
│   Lora 18px / 1.7                                        │  min 320,    │
│                                                          │  max 460)    │
├──────────── Previous · Page X of Y · Next ───────────────┤  Save button │
└──────────────────────────────────────────────────────────┴──────────────┘
```
The whole reader fills `calc(100vh - 56px)`. Only the text column scrolls; the sidebar scrolls internally with the save button pinned at the bottom.

Mobile/tablet (<1024px): reader takes full width; selecting text opens a bottom sheet at 65vh height with a dimmed backdrop; the same translator panel is rendered inside with a close (×) button. A **Translate** button in the toolbar reopens the sheet.

## Screen patterns

### Library
Header + upload button (subtle caption ".txt or .pdf · max 100 MB"), optional error banner, responsive card grid (1/2/3 columns). Empty state is a dashed-border panel with one primary action.

### Vocabulary
Pill filter row with counts + search field; stacked full-width list cards. Each row: word + chips on the left, status select and Delete on the right (stacks on tiny screens).

### Learn hub
Today's plan card with progress segments, streak chip and optional success banner; three task tiles (word / sentence / prompt) in a `md:grid-cols-3` grid, each with a full-width completion button at the bottom. Below: practice link cards with letter badges (S/W/F/Q/C), hover border turns accent, due-count badge on Flashcards. Stats strip in a quiet card at the bottom.

### Speaking / Writing
Single-column cards: header with back link, prompt/target card, input card, result card. Scores shown large (percent or /10) with a thin accent progress bar. Missing words as danger chips. Suggested corrections in a `bg-bg` block.

### Flashcards
Centered `max-w-xl` column. Large flip card (min-height 300px) with a small label row ("English"/"हिंदी", "Tap to reveal"/"Answer"), centered text, optional italic context. After flip, three equal-width rating buttons colour-coded: Again (danger), Good (accent), Easy (success).

### Quiz
Progress bar + question card with four full-width option buttons (circle letter prefix, accent ring when selected). Back on the left, Next/Submit on the right. Result view: score card + list of question review cards outlined in success or danger.

### Conversation
Full-height column (`calc(100vh - 56px)`), header with back/scenario/End, optional offline note, scrollable message area, and a bottom composer (or the end-of-session feedback card). Bubbles: assistant white with border on the left; user accent with white text on the right; both rounded-2xl with one squared corner toward the speaker.

## Feedback & states

- **Loading:** skeletons built from `animate-pulse` blocks matching the eventual layout (cards, text lines, page).
- **Errors:** danger-tinted panels (`border-danger/30 bg-danger/5 text-danger`) with inline **Try again** where recoverable; tiny actions show errors as short danger text.
- **Buttons:** consistent disabled opacity and not-allowed cursor; pending labels ("Uploading…", "Saving…", "Checking…", "Ending…") so users always see progress.
- **Destructive actions:** browser confirmation before deleting books and vocabulary items.
- **Direction/status chips:** `EN → HI` / `HI → EN`, `New` (accent), `Learning` (warning), `Known` (success), `cached` (neutral).

## Accessibility notes

- Semantic landmarks (`header`, `nav`, `main`, `aside`), labelled form controls (`label`, `aria-label` on selects and close button), keyboard-operable flashcard (Enter/Space) and visible `focus-visible` rings on buttons and cards.
- Colour is never the only signal: text labels accompany every coloured chip and button state.
- Touch targets use at least ~40px height on primary controls; mobile translator is reachable via a full-height sheet rather than a pinch target.
