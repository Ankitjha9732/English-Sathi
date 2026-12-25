# Setup

## Prerequisites

- **Python 3.11+** (tested on 3.13)
- **Node.js 18.17+** with npm (tested on Node 24)
- Chrome or Edge recommended (speech recognition); any modern browser works otherwise
- Internet access is needed only for live translations, dictionary enrichment, optional LLM feedback, and the initial dependency install

## 1. Backend

```bash
cd backend
python -m venv .venv
```

Activate the virtual environment:

- Windows (PowerShell): `.venv\Scripts\Activate.ps1`
- Windows (cmd): `.venv\Scripts\activate.bat`
- macOS/Linux: `source .venv/bin/activate`

Install dependencies:

```bash
pip install -r requirements.txt
```

Dependencies: `fastapi`, `uvicorn[standard]`, `pydantic`, `pymupdf`, `langdetect`, `httpx`, `python-multipart`.

### Configure keys

Copy the template and edit `backend/.env`:

```bash
cp .env.example .env
```

```env
# Required for translation (Google Cloud Translation Basic v2 key)
TRANSLATE_API_KEY=your-google-translate-api-key

# Optional — enables AI writing feedback and AI conversation replies
LLM_API_KEY=your-anthropic-or-openai-key
LLM_PROVIDER=anthropic          # or: openai
# LLM_MODEL=claude-3-5-haiku-latest
```

- Without a valid `TRANSLATE_API_KEY`, everything works except `/translate` (it returns `503` with a setup message shown in the sidebar).
- Without `LLM_API_KEY` (or with the placeholder), Writing uses the built-in rule-based checker and Conversation uses scripted replies.
- `LLM_PROVIDER=openai` uses `https://api.openai.com/v1/chat/completions` (default model `gpt-4o-mini`); `anthropic` uses the Messages API (default model `claude-3-5-haiku-latest`). Override with `LLM_MODEL`.
- `backend/main.py` loads `backend/.env` at startup without overriding variables already set in the shell.

On first start the backend creates `data/app.db`, `data/books/` and the schema automatically.

### Run

```bash
uvicorn main:app --reload --port 8000
```

- Health check: <http://localhost:8000/health> → `{"status":"ok"}`
- Interactive API docs: <http://localhost:8000/docs>

## 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

`frontend/.env.local` (and `.env.example`) contain:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
```

Open <http://localhost:3000> (redirects to `/library`).

Other scripts: `npm run build`, `npm run start` (port 3000), `npm run typecheck`.

CORS on the backend allows `http://localhost:3000` and `http://127.0.0.1:3000`. If you change the frontend port, update the allowed origins in `backend/main.py`.

## 3. First run walkthrough

1. Start backend and frontend (two terminals).
2. Open <http://localhost:3000>, go to **Library**, upload a `.txt` or text-based `.pdf` book (English or Hindi).
3. Click **Read**, highlight a word or sentence — the translation appears in the right sidebar. Press **Save to vocabulary**.
4. Open **Vocabulary** to see saved items; open **Learn** for the daily plan and practice tools.
5. Go to **Learn → Flashcards** to review the card created by saving a word.

## Troubleshooting

| Symptom | Cause / fix |
|---|---|
| Sidebar shows "Translation API key is not configured…" | Set `TRANSLATE_API_KEY` in `backend/.env` and restart Uvicorn. |
| Upload rejected: "This PDF has no selectable text (scanned PDFs are not supported)" | The PDF is an image scan. Use a text-based PDF or a `.txt` file. |
| Upload rejected: "This PDF is password protected" | Remove the password first. |
| "Cannot reach the backend. Is it running on port 8000?" | Start the backend or check `NEXT_PUBLIC_API_URL`. |
| Browser CORS error | Frontend must run on port 3000 (or update allowed origins in `backend/main.py`). |
| Start speaking button missing | Browser lacks SpeechRecognition; use Chrome/Edge or type your transcript. |
| Mic permission denied message | Allow microphone access in the browser or type what you said. |
| "Offline coach mode" note in Conversation | Expected without `LLM_API_KEY`; set the key for AI replies. |
| Port already in use | Stop the other process or run Uvicorn with another port and update `NEXT_PUBLIC_API_URL`. |
| `langdetect` mislabels a very short book | Upload a longer sample or accept the detected language; direction follows the stored language. |

## Reset local data

Stop the backend, then delete:

- `data/app.db` (books, vocabulary, flashcards, sessions, daily progress)
- `data/cache.json` (translation cache)
- files inside `data/books/` (uploaded book files)

They are recreated empty on the next start.
