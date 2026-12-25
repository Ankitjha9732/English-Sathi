import json
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException

from db import get_db, utc_now
from models import FlashcardReviewRequest

router = APIRouter()


@router.get("/flashcards/due")
def due_flashcards(db=Depends(get_db)) -> list[dict]:
    rows = db.execute(
        """
        select f.id, f.due_at, v.word, v.translation, v.direction, v.context
        from flashcards f
        join vocabulary v on v.id = f.vocabulary_id
        where f.due_at <= ?
        order by f.due_at asc
        limit 20
        """,
        (utc_now(),),
    ).fetchall()
    return [dict(row) for row in rows]


@router.post("/flashcards/{card_id}/review")
def review_flashcard(card_id: int, body: FlashcardReviewRequest, db=Depends(get_db)) -> dict:
    card = db.execute(
        "select id, vocabulary_id, interval_days, ease, repetitions from flashcards where id = ?",
        (card_id,),
    ).fetchone()
    if not card:
        raise HTTPException(status_code=404, detail="Flashcard not found")

    now = datetime.now(timezone.utc)
    interval = int(card["interval_days"] or 1)
    ease = float(card["ease"] or 2.5)
    reps = int(card["repetitions"] or 0)

    if body.rating == "again":
        due_dt = now + timedelta(minutes=10)
        ease = max(1.3, round(ease - 0.2, 2))
        reps = 0
    elif body.rating == "good":
        interval = max(1, interval * 2)
        due_dt = now + timedelta(days=interval)
        reps += 1
    else:  # easy
        interval = max(1, int(round(interval * 2.5)))
        ease = round(ease + 0.15, 2)
        due_dt = now + timedelta(days=interval)
        reps += 1

    due_at = due_dt.isoformat(timespec="microseconds")
    db.execute(
        "update flashcards set interval_days = ?, ease = ?, repetitions = ?, due_at = ?, last_reviewed_at = ? where id = ?",
        (interval, ease, reps, due_at, now.isoformat(timespec="microseconds"), card_id),
    )
    db.execute(
        "insert into practice_sessions (type, score, payload) values (?, ?, ?)",
        (
            "flashcard",
            None,
            json.dumps({"flashcard_id": card_id, "rating": body.rating}, ensure_ascii=False),
        ),
    )
    db.commit()
    return {"next_due_at": due_at, "interval_days": interval}
