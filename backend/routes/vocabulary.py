from fastapi import APIRouter, Depends, HTTPException

from db import get_db, utc_now
from models import VocabularyCreate, VocabularyUpdate

router = APIRouter()


@router.post("/vocabulary", status_code=201)
def create_vocabulary(body: VocabularyCreate, db=Depends(get_db)) -> dict:
    book_id = body.book_id
    if book_id is not None:
        if not db.execute("select id from books where id = ?", (book_id,)).fetchone():
            raise HTTPException(status_code=404, detail="Book not found")

    cur = db.execute(
        "insert into vocabulary (book_id, word, translation, direction, context) values (?, ?, ?, ?, ?)",
        (book_id, body.word, body.translation, body.direction, body.context),
    )
    vocab_id = cur.lastrowid
    fc = db.execute(
        "insert into flashcards (vocabulary_id, due_at, interval_days, ease, repetitions) values (?, ?, ?, ?, ?)",
        (vocab_id, utc_now(), 1, 2.5, 0),
    )
    db.commit()
    row = db.execute("select id, status from vocabulary where id = ?", (vocab_id,)).fetchone()
    return {"id": row["id"], "status": row["status"], "flashcard_id": fc.lastrowid}


@router.get("/vocabulary")
def list_vocabulary(status: str | None = None, q: str | None = None, db=Depends(get_db)) -> list[dict]:
    sql = "select id, book_id, word, translation, direction, context, status, created_at from vocabulary"
    clauses: list[str] = []
    params: list = []
    if status:
        clauses.append("status = ?")
        params.append(status)
    if q and q.strip():
        clauses.append("(word like ? or translation like ?)")
        like = f"%{q.strip()}%"
        params.extend([like, like])
    if clauses:
        sql += " where " + " and ".join(clauses)
    sql += " order by id desc"
    rows = db.execute(sql, params).fetchall()
    return [dict(row) for row in rows]


@router.patch("/vocabulary/{vocab_id}")
def update_vocabulary(vocab_id: int, body: VocabularyUpdate, db=Depends(get_db)) -> dict:
    cur = db.execute("update vocabulary set status = ? where id = ?", (body.status, vocab_id))
    if cur.rowcount == 0:
        raise HTTPException(status_code=404, detail="Vocabulary item not found")
    db.commit()
    row = db.execute("select id, status from vocabulary where id = ?", (vocab_id,)).fetchone()
    return {"id": row["id"], "status": row["status"]}


@router.delete("/vocabulary/{vocab_id}")
def delete_vocabulary(vocab_id: int, db=Depends(get_db)) -> dict:
    cur = db.execute("delete from vocabulary where id = ?", (vocab_id,))
    if cur.rowcount == 0:
        raise HTTPException(status_code=404, detail="Vocabulary item not found")
    db.commit()
    return {"ok": True}
