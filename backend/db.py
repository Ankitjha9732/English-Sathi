import sqlite3
from datetime import datetime, timezone
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data"
BOOKS_DIR = DATA_DIR / "books"
DB_PATH = DATA_DIR / "app.db"

SCHEMA = """
CREATE TABLE IF NOT EXISTS books (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  language TEXT NOT NULL,
  file_path TEXT NOT NULL,
  file_type TEXT NOT NULL,
  page_count INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS book_pages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  book_id INTEGER NOT NULL,
  page_number INTEGER NOT NULL,
  content TEXT NOT NULL,
  FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_pages_book ON book_pages(book_id, page_number);

CREATE TABLE IF NOT EXISTS vocabulary (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  book_id INTEGER,
  word TEXT NOT NULL,
  translation TEXT NOT NULL,
  direction TEXT NOT NULL,
  context TEXT,
  status TEXT DEFAULT 'new',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS flashcards (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  vocabulary_id INTEGER NOT NULL,
  due_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  interval_days INTEGER DEFAULT 1,
  ease REAL DEFAULT 2.5,
  repetitions INTEGER DEFAULT 0,
  last_reviewed_at TIMESTAMP,
  FOREIGN KEY (vocabulary_id) REFERENCES vocabulary(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_flashcards_due ON flashcards(due_at);

CREATE TABLE IF NOT EXISTS practice_sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  type TEXT NOT NULL,
  score REAL,
  payload TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS daily_progress (
  date TEXT PRIMARY KEY,
  tasks_done INTEGER DEFAULT 0,
  streak_days INTEGER DEFAULT 0,
  daily_word_done INTEGER DEFAULT 0,
  daily_sentence_done INTEGER DEFAULT 0,
  daily_prompt_done INTEGER DEFAULT 0
);
"""


def utc_now() -> str:
    """Consistent timestamp format (UTC ISO) used for all lexicographic date comparisons."""
    return datetime.now(timezone.utc).isoformat(timespec="microseconds")


def init_db() -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    BOOKS_DIR.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    try:
        conn.executescript(SCHEMA)
        conn.commit()
    finally:
        conn.close()


def get_db():
    # check_same_thread=False: FastAPI may run the dependency and the endpoint in
    # different threadpool threads. Single local user, so this is safe.
    conn = sqlite3.connect(DB_PATH, check_same_thread=False, timeout=10)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    try:
        yield conn
    finally:
        conn.close()
