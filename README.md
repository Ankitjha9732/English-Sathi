# English Sathi

Personal, local-only English learning web app: a book reader with an always-visible translation sidebar (English ↔ Hindi), plus a communication learning hub (daily plan, speaking, writing, flashcards, quiz, conversation roleplay).

No auth, no cloud, no multi-user. Everything runs on `localhost` with SQLite and local files.

## What it does

**Pillar 1 — Reader + sidebar translator**
- Upload a book (TXT or text-based PDF) in English OR Hindi.
- Read it in the app, navigate pages.
- Select any word or sentence → meaning appears instantly in the right sidebar.
- Direction is automatic: English book → Hindi, Hindi book → English.
- Word: meaning + pronunciation + example. Sentence: full translation.
- Save words/sentences to your vocabulary (also creates a flashcard).
- Translations are cached in `data/cache.json` (same text twice = instant).

**Pillar 2 — Communication practice**
- `/learn` — daily word + daily sentence + daily prompt, streak counter.
- `/learn/speaking` — read a sentence aloud, get a word-by-word score (Web Speech API).
- `/learn/writing` — write on a prompt, get AI corrections + feedback.
- `/learn/flashcards` — spaced repetition review (Again / Good / Easy).
- `/learn/quiz` — 5-question MCQ quiz generated from your saved words.
- `/learn/conversation` — roleplay chat with a coach in 6 scenarios (scripted replies offline, AI with a key).

## Repo structure

```text
english-sathi/
├── backend/
│   ├── main.py            # FastAPI app, CORS, /health, loads .env, runs migrations
│   ├── db.py              # SQLite setup (data/app.db), schema, connection helper
│   ├── models.py          # Pydantic request models
│   ├── extractor.py       # TXT/PDF text extraction (PyMuPDF)
│   ├── translator.py      # Translation provider + file cache + LLM helper
│   ├── content.py         # curated offline content (daily items, prompts, scenarios, quiz fallbacks)
│   ├── routes/
│   │   ├── books.py
│   │   ├── translate.py
│   │   ├── vocabulary.py
│   │   ├── flashcards.py
│   │   ├── learn.py       # daily hub, speaking, writing, quiz, conversation
│   │   └── practice.py    # /practice/stats
│   ├── requirements.txt
│   ├── .env               # local keys (gitignored) · .env.example template
├── frontend/
│   ├── app/               # library, reader, vocabulary, learn/*
│   ├── components/        # Reader, Sidebar, Navbar, Flashcard
│   ├── lib/api.ts         # types + fetch wrapper
│   ├── package.json
│   └── tailwind.config.ts
├── data/
│   ├── books/             # uploaded files
│   ├── app.db             # SQLite (created on first run)
│   └── cache.json         # translation cache (created on first run)
├── docs/                  # full docs: PRD, architecture, API, DB, features, UI/UX, roadmap, setup
└── README.md
```

## Setup

### Backend

```bash
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS/Linux:
source .venv/bin/activate
pip install -r requirements.txt
```

Edit `backend/.env`:

```env
TRANSLATE_API_KEY=your-google-translate-api-key
LLM_API_KEY=your-anthropic-or-openai-key
LLM_PROVIDER=anthropic
```

`LLM_API_KEY` is optional. Without it, writing uses rule-based feedback and conversation uses scripted replies.

Run:

```bash
uvicorn main:app --reload --port 8000
```

Health check: http://localhost:8000/health

### Frontend

```bash
cd frontend
npm install
npm run dev
```

`frontend/.env.local` already contains `NEXT_PUBLIC_API_URL=http://localhost:8000`.

Open http://localhost:3000

## Notes

- Translation uses Google Cloud Translation (Basic v2) with an API key.
- Word enrichment (pronunciation, part of speech, example) uses the free dictionaryapi.dev for English words, best-effort.
- SQLite lives at `data/app.db` and is auto-created/migrated when the backend starts.
- Speaking practice needs Chrome or Edge (browser SpeechRecognition API).
