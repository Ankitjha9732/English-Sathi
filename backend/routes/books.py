import hashlib
from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import FileResponse

from db import BOOKS_DIR, get_db
from extractor import extract_text
from translator import detect_language

router = APIRouter()

ALLOWED_EXT = {"pdf", "txt"}


def _book_row_to_dict(row) -> dict:
    return {
        "id": row["id"],
        "title": row["title"],
        "language": row["language"],
        "file_type": row["file_type"],
        "page_count": row["page_count"],
        "created_at": row["created_at"],
    }


@router.post("/books/upload")
async def upload_book(file: UploadFile = File(...), db=Depends(get_db)) -> dict:
    filename = file.filename or "book"
    ext = Path(filename).suffix.lower().lstrip(".")
    if ext not in ALLOWED_EXT:
        raise HTTPException(status_code=400, detail="Only .txt and .pdf files are supported")

    data = await file.read()
    if not data:
        raise HTTPException(status_code=400, detail="The uploaded file is empty")
    if len(data) > 100 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="File is too large (max 100 MB)")

    try:
        pages = await run_in_threadpool(extract_text, data, ext)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    language = await run_in_threadpool(detect_language, "\n".join(pages[:2]))
    title = Path(filename).stem.strip() or "Untitled"

    BOOKS_DIR.mkdir(parents=True, exist_ok=True)
    cur = db.execute(
        "insert into books (title, language, file_path, file_type, page_count) values (?, ?, ?, ?, ?)",
        (title, language, "", ext, len(pages)),
    )
    book_id = cur.lastrowid
    stored_name = f"{book_id}.{ext}"
    target = BOOKS_DIR / stored_name
    received_sha256 = hashlib.sha256(data).hexdigest()

    try:
        # Store the uploaded bytes verbatim — never re-save or rewrite the PDF.
        target.write_bytes(data)
        if hashlib.sha256(target.read_bytes()).hexdigest() != received_sha256:
            raise HTTPException(status_code=500, detail="Stored file failed the integrity check")
        db.execute("update books set file_path = ? where id = ?", (stored_name, book_id))
        db.executemany(
            "insert into book_pages (book_id, page_number, content) values (?, ?, ?)",
            [(book_id, i + 1, content) for i, content in enumerate(pages)],
        )
        db.commit()
    except HTTPException:
        db.rollback()
        target.unlink(missing_ok=True)
        raise
    except Exception as exc:
        db.rollback()
        target.unlink(missing_ok=True)
        raise HTTPException(status_code=500, detail="Could not save the uploaded file") from exc

    return {
        "id": book_id,
        "title": title,
        "language": language,
        "file_type": ext,
        "page_count": len(pages),
    }


@router.get("/books")
def list_books(db=Depends(get_db)) -> list[dict]:
    rows = db.execute(
        "select id, title, language, file_type, page_count, created_at from books order by id desc"
    ).fetchall()
    return [_book_row_to_dict(row) for row in rows]


@router.get("/books/{book_id}")
def get_book(book_id: int, db=Depends(get_db)) -> dict:
    row = db.execute(
        "select id, title, language, file_type, page_count, created_at from books where id = ?",
        (book_id,),
    ).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Book not found")
    return _book_row_to_dict(row)


@router.get("/books/{book_id}/file")
def get_book_file(book_id: int, db=Depends(get_db)):
    row = db.execute(
        "select file_path, file_type from books where id = ?", (book_id,)
    ).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Book not found")
    if row["file_type"] != "pdf":
        raise HTTPException(status_code=404, detail="This book has no PDF file")

    books_root = BOOKS_DIR.resolve()
    candidate = (books_root / row["file_path"]).resolve()
    if books_root not in candidate.parents or not candidate.is_file():
        raise HTTPException(status_code=404, detail="The original PDF file is missing")

    # FileResponse streams the original bytes and handles HTTP Range requests.
    return FileResponse(
        candidate,
        media_type="application/pdf",
        headers={"Content-Disposition": "inline"},
    )


@router.post("/books/{book_id}/re-extract")
async def re_extract_book(book_id: int, db=Depends(get_db)) -> dict:
    row = db.execute(
        "select id, title, language, file_path, file_type, page_count, created_at from books where id = ?",
        (book_id,),
    ).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Book not found")

    books_root = BOOKS_DIR.resolve()
    stored_path = row["file_path"] or ""
    candidate = (books_root / stored_path).resolve()
    if not stored_path or books_root not in candidate.parents or not candidate.is_file():
        raise HTTPException(status_code=404, detail="The original book file is missing")

    try:
        data = await run_in_threadpool(candidate.read_bytes)
        pages = await run_in_threadpool(extract_text, data, row["file_type"])
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except OSError as exc:
        raise HTTPException(status_code=500, detail="Could not read the stored book file") from exc

    try:
        # Only the extracted page text is replaced — vocabulary stays untouched.
        db.execute("delete from book_pages where book_id = ?", (book_id,))
        db.executemany(
            "insert into book_pages (book_id, page_number, content) values (?, ?, ?)",
            [(book_id, i + 1, content) for i, content in enumerate(pages)],
        )
        db.execute("update books set page_count = ? where id = ?", (len(pages), book_id))
        db.commit()
    except Exception as exc:
        db.rollback()
        raise HTTPException(status_code=500, detail="Could not update the book text") from exc

    updated = db.execute(
        "select id, title, language, file_type, page_count, created_at from books where id = ?",
        (book_id,),
    ).fetchone()
    return _book_row_to_dict(updated)


@router.get("/books/{book_id}/pages/{page_number}")
def get_page(book_id: int, page_number: int, db=Depends(get_db)) -> dict:
    if not db.execute("select id from books where id = ?", (book_id,)).fetchone():
        raise HTTPException(status_code=404, detail="Book not found")
    row = db.execute(
        "select page_number, content from book_pages where book_id = ? and page_number = ?",
        (book_id, page_number),
    ).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Page not found")
    return {"page_number": row["page_number"], "content": row["content"]}


@router.delete("/books/{book_id}")
def delete_book(book_id: int, db=Depends(get_db)) -> dict:
    row = db.execute("select id, file_path from books where id = ?", (book_id,)).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Book not found")

    try:
        (BOOKS_DIR / row["file_path"]).unlink(missing_ok=True)
    except Exception:
        pass

    db.execute("update vocabulary set book_id = null where book_id = ?", (book_id,))
    db.execute("delete from books where id = ?", (book_id,))
    db.commit()
    return {"ok": True}
