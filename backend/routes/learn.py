import difflib
import json
import random
import re
from collections import Counter
from datetime import date, timedelta

from fastapi import APIRouter, Depends, HTTPException, Query

import content
from db import get_db
from models import (
    ConversationEndRequest,
    ConversationMessageRequest,
    ConversationStartRequest,
    DailyCompleteRequest,
    QuizSubmitRequest,
    SpeakingAttemptRequest,
    WritingCheckRequest,
)
from translator import llm_configured, llm_text, parse_json_object

router = APIRouter(prefix="/learn")

TASK_COLUMNS = {
    "word": "daily_word_done",
    "sentence": "daily_sentence_done",
    "prompt": "daily_prompt_done",
}


# ---------------------------------------------------------------------------
# Daily hub
# ---------------------------------------------------------------------------


def _day_row(db, day: date):
    return db.execute("select * from daily_progress where date = ?", (day.isoformat(),)).fetchone()


def _day_complete(row) -> bool:
    return bool(
        row
        and row["daily_word_done"]
        and row["daily_sentence_done"]
        and row["daily_prompt_done"]
    )


def _streak(db, today: date) -> int:
    """Consecutive fully-completed days ending today (or yesterday if today isn't complete yet)."""
    cursor = today if _day_complete(_day_row(db, today)) else today - timedelta(days=1)
    count = 0
    while _day_complete(_day_row(db, cursor)):
        count += 1
        cursor -= timedelta(days=1)
    return count


def _daily_payload(db) -> dict:
    today = date.today()
    ordinal = today.toordinal()
    words = content.DAILY_WORDS
    sentences = content.DAILY_SENTENCES
    prompts = content.DAILY_PROMPTS
    row = _day_row(db, today)
    done = {
        "word": bool(row and row["daily_word_done"]),
        "sentence": bool(row and row["daily_sentence_done"]),
        "prompt": bool(row and row["daily_prompt_done"]),
    }
    return {
        "date": today.isoformat(),
        "word": words[ordinal % len(words)],
        "sentence": sentences[ordinal % len(sentences)],
        "prompt": prompts[ordinal % len(prompts)],
        "done": done,
        "tasks_done": sum(1 for value in done.values() if value),
        "streak_days": _streak(db, today),
        "all_done": all(done.values()),
    }


@router.get("/daily")
def get_daily(db=Depends(get_db)) -> dict:
    return _daily_payload(db)


@router.post("/daily/complete")
def complete_daily_task(body: DailyCompleteRequest, db=Depends(get_db)) -> dict:
    today = date.today()
    db.execute("insert or ignore into daily_progress (date) values (?)", (today.isoformat(),))
    column = TASK_COLUMNS[body.task]
    db.execute(f"update daily_progress set {column} = 1 where date = ?", (today.isoformat(),))
    row = _day_row(db, today)
    tasks_done = int(row["daily_word_done"]) + int(row["daily_sentence_done"]) + int(row["daily_prompt_done"])
    streak = _streak(db, today)
    db.execute(
        "update daily_progress set tasks_done = ?, streak_days = ? where date = ?",
        (tasks_done, streak, today.isoformat()),
    )
    db.execute(
        "insert into practice_sessions (type, score, payload) values ('daily', null, ?)",
        (json.dumps({"task": body.task, "date": today.isoformat()}),),
    )
    db.commit()
    return _daily_payload(db)


# ---------------------------------------------------------------------------
# Speaking
# ---------------------------------------------------------------------------


def _words(text: str) -> list[str]:
    return re.findall(r"[a-z0-9']+", (text or "").lower())


@router.get("/speaking/sentences")
def speaking_sentences() -> list[dict]:
    return content.SPEAKING_SENTENCES


@router.post("/speaking/attempt")
def speaking_attempt(body: SpeakingAttemptRequest, db=Depends(get_db)) -> dict:
    target_words = _words(body.target_sentence)
    spoken_words = _words(body.transcript)
    if not target_words:
        raise HTTPException(status_code=422, detail="Target sentence has no speakable words")

    ratio = difflib.SequenceMatcher(None, target_words, spoken_words).ratio()
    diff = Counter(target_words) - Counter(spoken_words)
    missing: list[str] = []
    remaining = Counter(diff)
    for word in target_words:
        if remaining[word] > 0:
            missing.append(word)
            remaining[word] -= 1

    if ratio >= 0.9:
        feedback = "Excellent! That was very close to the target sentence."
    elif ratio >= 0.75:
        feedback = "Good job! A few words need a little more practice."
    elif ratio >= 0.5:
        feedback = "Nice attempt. Practice the missing words slowly and try again."
    else:
        feedback = "Keep trying! Listen to the sentence again and repeat it part by part."

    db.execute(
        "insert into practice_sessions (type, score, payload) values ('speaking', ?, ?)",
        (
            round(ratio * 100, 1),
            json.dumps(
                {"target_sentence": body.target_sentence[:500], "transcript": body.transcript[:2000]},
                ensure_ascii=False,
            ),
        ),
    )
    db.commit()
    return {
        "score": round(ratio, 3),
        "score_percent": round(ratio * 100, 1),
        "feedback": feedback,
        "missing_words": missing,
        "matched_words": len(target_words) - len(missing),
        "total_words": len(target_words),
    }


# ---------------------------------------------------------------------------
# Writing
# ---------------------------------------------------------------------------


def _autofix_writing(text: str) -> str:
    fixed = re.sub(r"[ \t]+", " ", text.replace("\r\n", "\n").replace("\r", "\n")).strip()
    fixed = re.sub(r"\bi\b", "I", fixed)
    fixed = re.sub(r"(^|[.!?]\s+)([a-z])", lambda m: m.group(1) + m.group(2).upper(), fixed)
    fixed = re.sub(r"\s+([.,!?])", r"\1", fixed)
    if fixed and fixed[-1] not in ".!?":
        fixed += "."
    return fixed


def _rule_based_writing(text: str) -> dict:
    words = re.findall(r"[A-Za-z']+", text)
    sentences = [s.strip() for s in re.split(r"[.!?]+", text) if s.strip()]
    issues: list[str] = []

    if re.search(r"\bi\b", text):
        issues.append("Always capitalize the pronoun 'I'.")
    if any(s and s[0].isalpha() and s[0].islower() for s in sentences):
        issues.append("Start every sentence with a capital letter.")
    if text.strip() and text.strip()[-1] not in ".!?":
        issues.append("End your sentences with a full stop, question mark or exclamation mark.")
    if len(words) < 12:
        issues.append("Try to write a little more — aim for at least 4-5 sentences.")
    if re.search(r"\s{2,}", text) or re.search(r"\s+[.,!?]", text):
        issues.append("Avoid extra spaces before punctuation or between words.")
    if len(words) >= 20 and len(sentences) == 1:
        issues.append("Break long writing into shorter sentences with full stops.")

    score = 7.0
    if len(words) >= 25:
        score += 1.5
    if len(words) >= 45:
        score += 0.5
    if len(sentences) >= 3:
        score += 1
    score -= min(3.0, 0.5 * len(issues))
    score = max(3.0 if words else 0.0, min(10.0, round(score * 2) / 2))

    if issues:
        feedback = "Good effort! Here are a few things to improve."
        suggestions = issues[:4]
    else:
        feedback = "Great work! Your writing is clear and well-formed."
        suggestions = ["Your punctuation and capitals look good. Keep writing daily!"]

    return {
        "corrected": _autofix_writing(text),
        "feedback": feedback,
        "score": score,
        "suggestions": suggestions,
        "source": "rules",
    }


def _llm_writing_check(prompt: str, text: str) -> dict | None:
    if not llm_configured():
        return None
    system = (
        "You are an encouraging English writing coach for Hindi-speaking learners. "
        "Correct the student's writing gently and explain briefly in simple English. "
        "Respond with JSON only, in this exact shape: "
        '{"corrected": string, "feedback": string, "score": number between 0 and 10, '
        '"suggestions": [string, ...]}'
    )
    user = f"Prompt: {prompt}\n\nStudent's writing:\n{text}"
    try:
        raw = llm_text(system, user, max_tokens=700)
    except Exception:
        return None
    if not raw:
        return None
    data = parse_json_object(raw)
    corrected = data.get("corrected")
    feedback = data.get("feedback")
    if not isinstance(corrected, str) or not isinstance(feedback, str):
        return None
    try:
        score = float(data.get("score", 6))
    except (TypeError, ValueError):
        score = 6.0
    suggestions = data.get("suggestions")
    if not isinstance(suggestions, list):
        suggestions = []
    suggestions = [str(item) for item in suggestions if item][:5]
    return {
        "corrected": corrected.strip(),
        "feedback": feedback.strip(),
        "score": max(0, min(10, round(score, 1))),
        "suggestions": suggestions,
        "source": "llm",
    }


@router.get("/writing/prompts")
def writing_prompts() -> list[dict]:
    return content.WRITING_PROMPTS


@router.post("/writing/check")
def writing_check(body: WritingCheckRequest, db=Depends(get_db)) -> dict:
    result = _llm_writing_check(body.prompt, body.text) or _rule_based_writing(body.text)
    score = float(result["score"])
    db.execute(
        "insert into practice_sessions (type, score, payload) values ('writing', ?, ?)",
        (
            round(score * 10, 1),
            json.dumps({"prompt": body.prompt[:500], "words": len(body.text.split())}, ensure_ascii=False),
        ),
    )
    db.commit()
    return {**result, "score_percent": round(score * 10, 1)}


# ---------------------------------------------------------------------------
# Quiz
# ---------------------------------------------------------------------------


def _option_text(item: dict) -> str:
    return item["translation"] if item["direction"] == "en-hi" else item["word"]


@router.get("/quiz/start")
def quiz_start(count: int = Query(default=5, ge=1, le=10), db=Depends(get_db)) -> dict:
    rows = db.execute(
        "select id, word, translation, direction from vocabulary order by id desc limit 50"
    ).fetchall()
    source = "vocabulary"
    if len(rows) >= 4:
        pool = [
            {
                "vocab_id": row["id"],
                "word": row["word"],
                "translation": row["translation"],
                "direction": row["direction"],
            }
            for row in rows
        ]
    else:
        source = "starter"
        pool = [
            {
                "vocab_id": None,
                "word": pair["word"],
                "translation": pair["translation"],
                "direction": "en-hi",
            }
            for pair in content.QUIZ_FALLBACK_PAIRS
        ]

    picked = random.sample(pool, k=min(count, len(pool)))
    questions: list[dict] = []
    for item in picked:
        correct = _option_text(item)
        candidates: list[str] = []
        for other in pool:
            text = _option_text(other)
            if text != correct and text not in candidates:
                candidates.append(text)
        for word, translation in ((p["word"], p["translation"]) for p in content.QUIZ_FALLBACK_PAIRS):
            if len(candidates) >= 3:
                break
            text = translation if item["direction"] == "en-hi" else word
            if text != correct and text not in candidates:
                candidates.append(text)
        random.shuffle(candidates)
        options = [correct] + candidates[:3]
        random.shuffle(options)
        if item["direction"] == "en-hi":
            prompt = f'What does "{item["word"]}" mean?'
        else:
            prompt = f'Which English word means "{item["translation"]}"?'
        questions.append(
            {
                "vocab_id": item["vocab_id"],
                "word": item["word"],
                "translation": item["translation"],
                "direction": item["direction"],
                "prompt": prompt,
                "options": options,
                "answer_index": options.index(correct),
            }
        )

    db.execute(
        "insert into practice_sessions (type, score, payload) values ('quiz_pending', null, ?)",
        (json.dumps({"questions": questions}, ensure_ascii=False),),
    )
    db.commit()
    return {
        "source": source,
        "total": len(questions),
        "questions": [
            {"index": i, "prompt": q["prompt"], "options": q["options"]} for i, q in enumerate(questions)
        ],
    }


@router.post("/quiz/submit")
def quiz_submit(body: QuizSubmitRequest, db=Depends(get_db)) -> dict:
    pending = db.execute(
        "select id, payload from practice_sessions where type = 'quiz_pending' order by id desc limit 1"
    ).fetchone()
    if not pending:
        raise HTTPException(status_code=404, detail="No active quiz. Start a new quiz first.")

    try:
        questions = json.loads(pending["payload"]).get("questions", [])
    except (TypeError, ValueError):
        questions = []
    if not questions:
        db.execute("delete from practice_sessions where id = ?", (pending["id"],))
        db.commit()
        raise HTTPException(status_code=404, detail="The quiz has no questions. Start a new quiz.")

    results: list[dict] = []
    correct_count = 0
    for i, question in enumerate(questions):
        options = question.get("options", [])
        answer_index = question.get("answer_index", -1)
        chosen = body.answers[i] if i < len(body.answers) else -1
        valid = isinstance(chosen, int) and 0 <= chosen < len(options)
        is_correct = valid and chosen == answer_index
        if is_correct:
            correct_count += 1
            if question.get("vocab_id") is not None:
                db.execute(
                    "update vocabulary set status = 'learning' where id = ? and status = 'new'",
                    (question["vocab_id"],),
                )
        results.append(
            {
                "prompt": question.get("prompt", ""),
                "word": question.get("word", ""),
                "translation": question.get("translation", ""),
                "your_answer": options[chosen] if valid else None,
                "correct_answer": options[answer_index] if 0 <= answer_index < len(options) else None,
                "is_correct": is_correct,
            }
        )

    total = len(questions)
    score = round(correct_count / total * 100, 1)
    db.execute("delete from practice_sessions where id = ?", (pending["id"],))
    db.execute(
        "insert into practice_sessions (type, score, payload) values ('quiz', ?, ?)",
        (score, json.dumps({"correct": correct_count, "total": total}, ensure_ascii=False)),
    )
    db.commit()
    return {"score": score, "correct": correct_count, "total": total, "results": results}


# ---------------------------------------------------------------------------
# Conversation roleplay
# ---------------------------------------------------------------------------


def _scenario(scenario_id: str) -> dict:
    for scenario in content.CONVERSATION_SCENARIOS:
        if scenario["id"] == scenario_id:
            return scenario
    raise HTTPException(status_code=404, detail="Conversation scenario not found")


def _load_conversation(db, session_id: int):
    row = db.execute(
        "select id, payload from practice_sessions where id = ? and type = 'conversation'",
        (session_id,),
    ).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Conversation session not found")
    try:
        payload = json.loads(row["payload"])
    except (TypeError, ValueError):
        payload = {}
    return row, payload


def _conversation_reply(scenario: dict, messages: list[dict]) -> str:
    if llm_configured():
        transcript = "\n".join(
            f"{'Learner' if m['role'] == 'user' else 'Coach'}: {m['content']}" for m in messages[-16:]
        )
        system = (
            scenario["system"]
            + " Reply in simple English in 1-3 sentences and ask one follow-up question. "
            "If the learner makes a clear mistake, add a short note in parentheses starting with 'Correction:'. "
            "Reply with plain text only."
        )
        try:
            reply = llm_text(system, transcript, max_tokens=250)
            if reply:
                return reply
        except Exception:
            pass

    assistant_turns = sum(1 for m in messages if m["role"] == "assistant")
    fallback = scenario["fallback"]
    return fallback[(assistant_turns - 1) % len(fallback)]


def _rule_based_conversation_end(user_messages: list[str]) -> dict:
    turns = len(user_messages)
    if turns == 0:
        return {
            "score": 0,
            "feedback": "You ended the session before replying. Try sending at least one message next time.",
            "strengths": [],
            "improvements": ["Start by answering the opening question with a short sentence."],
            "turns": 0,
        }

    all_words = [w for msg in user_messages for w in _words(msg)]
    avg_words = len(all_words) / turns
    score = min(10.0, round(5 + turns * 0.5 + (1 if avg_words >= 6 else 0), 1))
    strengths = ["You kept the conversation going in English."]
    if avg_words >= 6:
        strengths.append("You wrote complete, readable sentences.")
    improvements: list[str] = []
    if avg_words < 5:
        improvements.append("Try longer replies — aim for 6-10 words per answer.")
    if not any(msg.strip()[-1:] in ".!?" for msg in user_messages if msg.strip()):
        improvements.append("End your sentences with a full stop or question mark.")
    if not any("?" in msg for msg in user_messages):
        improvements.append("Ask a question back to keep the conversation natural.")
    if not improvements:
        improvements.append("Keep practicing daily to build speed and confidence.")
    feedback = (
        f"Good job! You completed {turns} turn{'s' if turns != 1 else ''} "
        f"and wrote about {round(avg_words)} words per reply on average."
    )
    return {"score": score, "feedback": feedback, "strengths": strengths, "improvements": improvements, "turns": turns}


def _llm_conversation_end(scenario: dict, messages: list[dict]) -> dict | None:
    if not llm_configured():
        return None
    user_messages = [m["content"] for m in messages if m["role"] == "user"]
    if not user_messages:
        return None
    transcript = "\n".join(
        f"{'Learner' if m['role'] == 'user' else 'Coach'}: {m['content']}" for m in messages[-20:]
    )
    system = (
        "You are an encouraging English speaking coach for Hindi-speaking learners. "
        "Review the roleplay transcript and give brief, kind feedback in simple English. "
        "Respond with JSON only: "
        '{"feedback": string, "strengths": [string, ...], "improvements": [string, ...], '
        '"score": number between 0 and 10}'
    )
    user = f"Scenario: {scenario['title']}\n\nTranscript:\n{transcript}"
    try:
        raw = llm_text(system, user, max_tokens=500)
    except Exception:
        return None
    if not raw:
        return None
    data = parse_json_object(raw)
    feedback = data.get("feedback")
    if not isinstance(feedback, str):
        return None
    try:
        score = max(0.0, min(10.0, float(data.get("score", 6))))
    except (TypeError, ValueError):
        score = 6.0
    strengths = data.get("strengths")
    improvements = data.get("improvements")
    return {
        "score": round(score, 1),
        "feedback": feedback.strip(),
        "strengths": [str(s) for s in strengths][:4] if isinstance(strengths, list) else [],
        "improvements": [str(s) for s in improvements][:4] if isinstance(improvements, list) else [],
        "turns": len(user_messages),
    }


@router.get("/conversation/scenarios")
def conversation_scenarios() -> list[dict]:
    return [
        {"id": s["id"], "title": s["title"], "description": s["description"]}
        for s in content.CONVERSATION_SCENARIOS
    ]


@router.post("/conversation/start")
def conversation_start(body: ConversationStartRequest, db=Depends(get_db)) -> dict:
    scenario = _scenario(body.scenario)
    payload = {
        "scenario": scenario["id"],
        "messages": [{"role": "assistant", "content": scenario["opening"]}],
        "ended": False,
    }
    cur = db.execute(
        "insert into practice_sessions (type, score, payload) values ('conversation', null, ?)",
        (json.dumps(payload, ensure_ascii=False),),
    )
    session_id = cur.lastrowid
    db.commit()
    return {
        "session_id": session_id,
        "scenario": scenario["id"],
        "title": scenario["title"],
        "reply": scenario["opening"],
        "uses_llm": llm_configured(),
    }


@router.post("/conversation/message")
def conversation_message(body: ConversationMessageRequest, db=Depends(get_db)) -> dict:
    row, payload = _load_conversation(db, body.session_id)
    if payload.get("ended"):
        raise HTTPException(status_code=400, detail="This conversation has already ended.")
    scenario = _scenario(payload.get("scenario", ""))
    messages: list[dict] = list(payload.get("messages") or [])
    messages.append({"role": "user", "content": body.message})

    reply = _conversation_reply(scenario, messages)
    messages.append({"role": "assistant", "content": reply})

    payload["messages"] = messages[-100:]
    db.execute(
        "update practice_sessions set payload = ? where id = ?",
        (json.dumps(payload, ensure_ascii=False), row["id"]),
    )
    db.commit()
    return {"session_id": row["id"], "reply": reply}


@router.post("/conversation/end")
def conversation_end(body: ConversationEndRequest, db=Depends(get_db)) -> dict:
    row, payload = _load_conversation(db, body.session_id)
    messages: list[dict] = list(payload.get("messages") or [])

    if payload.get("ended") and payload.get("result"):
        return payload["result"]

    scenario = _scenario(payload.get("scenario", ""))
    user_messages = [m["content"] for m in messages if m.get("role") == "user"]
    result = _llm_conversation_end(scenario, messages) or _rule_based_conversation_end(user_messages)
    result["score_percent"] = round(float(result["score"]) * 10, 1)

    payload["ended"] = True
    payload["result"] = result
    db.execute(
        "update practice_sessions set score = ?, payload = ? where id = ?",
        (result["score_percent"], json.dumps(payload, ensure_ascii=False), row["id"]),
    )
    db.commit()
    return result
