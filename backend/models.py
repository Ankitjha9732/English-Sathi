from typing import Literal

from pydantic import BaseModel, Field

Direction = Literal["en-hi", "hi-en"]
SelectionType = Literal["word", "sentence"]
VocabStatus = Literal["new", "learning", "known"]
Rating = Literal["again", "good", "easy"]
DailyTask = Literal["word", "sentence", "prompt"]


class TranslateRequest(BaseModel):
    book_id: int
    text: str = Field(max_length=1000)
    type: SelectionType


class AdhocTranslateRequest(BaseModel):
    text: str = Field(max_length=1000)
    direction: Literal["auto", "en-hi", "hi-en"] = "auto"


class VocabularyCreate(BaseModel):
    word: str = Field(min_length=1, max_length=1000)
    translation: str = Field(min_length=1, max_length=2000)
    direction: Direction
    book_id: int | None = None
    context: str | None = Field(default=None, max_length=2000)


class VocabularyUpdate(BaseModel):
    status: VocabStatus


class FlashcardReviewRequest(BaseModel):
    rating: Rating


class DailyCompleteRequest(BaseModel):
    task: DailyTask


class SpeakingAttemptRequest(BaseModel):
    target_sentence: str = Field(min_length=1, max_length=500)
    transcript: str = Field(min_length=1, max_length=2000)
    score: float = Field(ge=0.0, le=1.0)


class WritingCheckRequest(BaseModel):
    prompt: str = Field(min_length=1, max_length=500)
    text: str = Field(min_length=1, max_length=5000)


class QuizSubmitRequest(BaseModel):
    answers: list[int] = Field(max_length=20)


class ConversationStartRequest(BaseModel):
    scenario: str = Field(min_length=1, max_length=50)


class ConversationMessageRequest(BaseModel):
    session_id: int
    message: str = Field(min_length=1, max_length=1000)


class ConversationEndRequest(BaseModel):
    session_id: int
