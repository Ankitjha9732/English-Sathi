from fastapi import APIRouter, Depends

from db import get_db

router = APIRouter(prefix="/practice")

TRACKED_TYPES = ("speaking", "writing", "quiz", "conversation")


@router.get("/stats")
def practice_stats(db=Depends(get_db)) -> dict:
    rows = db.execute(
        "select type, count(*) as count, avg(score) as avg_score from practice_sessions "
        "where type in ('speaking', 'writing', 'quiz', 'conversation') and score is not null group by type"
    ).fetchall()
    by_type: dict[str, dict] = {t: {"count": 0, "avg_score": None} for t in TRACKED_TYPES}
    total = 0
    for row in rows:
        count = int(row["count"] or 0)
        total += count
        by_type[row["type"]] = {
            "count": count,
            "avg_score": round(float(row["avg_score"]), 1) if row["avg_score"] is not None else None,
        }

    recent_rows = db.execute(
        "select id, type, score, created_at from practice_sessions "
        "where type in ('speaking', 'writing', 'quiz', 'conversation') and score is not null order by id desc limit 10"
    ).fetchall()

    return {
        "total_sessions": total,
        "by_type": by_type,
        "recent": [
            {
                "id": row["id"],
                "type": row["type"],
                "score": row["score"],
                "created_at": row["created_at"],
            }
            for row in recent_rows
        ],
    }
