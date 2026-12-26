export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export class ApiError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

type RequestOptions = Omit<RequestInit, "body"> & { json?: unknown; body?: BodyInit | null };

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { json, headers, ...rest } = options;
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...rest,
      headers: {
        ...(json !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(headers ?? {}),
      },
      body: json !== undefined ? JSON.stringify(json) : rest.body,
      cache: "no-store",
    });
  } catch (err) {
    if ((err as Error)?.name === "AbortError") throw err;
    throw new ApiError(0, "NETWORK_ERROR", "Cannot reach the backend. Is it running on port 8000?");
  }

  if (!res.ok) {
    let code = `HTTP_${res.status}`;
    let message = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (typeof data?.error?.code === "string") code = data.error.code;
      if (data?.error?.message) message = data.error.message;
      else if (typeof data?.detail === "string") message = data.detail;
      else if (Array.isArray(data?.detail)) {
        message = data.detail
          .map((item: { msg?: string }) => item?.msg ?? "Invalid input")
          .join("; ");
      }
    } catch {
      // keep the generic message
    }
    throw new ApiError(res.status, code, message);
  }

  return (await res.json()) as T;
}

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type Direction = "en-hi" | "hi-en";
export type SelectionType = "word" | "sentence";
export type VocabStatus = "new" | "learning" | "known";
export type Rating = "again" | "good" | "easy";
export type DailyTask = "word" | "sentence" | "prompt";

export interface Book {
  id: number;
  title: string;
  language: string;
  file_type: "pdf" | "txt";
  page_count: number;
  created_at: string;
}

export interface BookPage {
  page_number: number;
  content: string;
}

export interface TranslateResult {
  source_text: string;
  direction: Direction;
  translation: string;
  pronunciation: string | null;
  part_of_speech: string | null;
  example: string | null;
  cached: boolean;
}

export interface VocabItem {
  id: number;
  book_id: number | null;
  word: string;
  translation: string;
  direction: Direction;
  context: string | null;
  status: VocabStatus;
  created_at: string;
}

export interface FlashcardDue {
  id: number;
  due_at: string;
  word: string;
  translation: string;
  direction: Direction;
  context: string | null;
}

export interface FlashcardReviewResult {
  next_due_at: string;
  interval_days: number;
}

export interface DailyWord {
  word: string;
  translation: string;
  pronunciation: string;
  part_of_speech: string;
  example: string;
  example_hi: string;
}

export interface DailyPayload {
  date: string;
  word: DailyWord;
  sentence: { english: string; hindi: string };
  prompt: { kind: "writing" | "speaking"; prompt: string; hint: string };
  done: Record<DailyTask, boolean>;
  tasks_done: number;
  streak_days: number;
  all_done: boolean;
}

export interface SpeakingSentence {
  english: string;
  hindi: string;
}

export interface SpeakingResult {
  score: number;
  score_percent: number;
  feedback: string;
  missing_words: string[];
  matched_words: number;
  total_words: number;
}

export interface WritingPrompt {
  prompt: string;
  hint: string;
}

export interface WritingResult {
  corrected: string;
  feedback: string;
  score: number;
  suggestions: string[];
  source: "llm" | "rules";
  score_percent: number;
}

export interface QuizQuestion {
  index: number;
  prompt: string;
  options: string[];
}

export interface QuizStart {
  source: "vocabulary" | "starter";
  total: number;
  questions: QuizQuestion[];
}

export interface QuizResultItem {
  prompt: string;
  word: string;
  translation: string;
  your_answer: string | null;
  correct_answer: string | null;
  is_correct: boolean;
}

export interface QuizResult {
  score: number;
  correct: number;
  total: number;
  results: QuizResultItem[];
}

export interface Scenario {
  id: string;
  title: string;
  description: string;
}

export interface ConversationStart {
  session_id: number;
  scenario: string;
  title: string;
  reply: string;
  uses_llm: boolean;
}

export interface ConversationEndResult {
  score: number;
  score_percent: number;
  feedback: string;
  strengths: string[];
  improvements: string[];
  turns: number;
}

export interface PracticeStats {
  total_sessions: number;
  by_type: Record<string, { count: number; avg_score: number | null }>;
  recent: { id: number; type: string; score: number | null; created_at: string }[];
}

// ---------------------------------------------------------------------------
// Books
// ---------------------------------------------------------------------------

export function uploadBook(file: File): Promise<Book> {
  const form = new FormData();
  form.append("file", file);
  return request<Book>("/books/upload", { method: "POST", body: form });
}

export function listBooks(): Promise<Book[]> {
  return request<Book[]>("/books");
}

export function getBook(bookId: number): Promise<Book> {
  return request<Book>(`/books/${bookId}`);
}

export function bookFileUrl(bookId: number): string {
  return `${API_URL}/books/${bookId}/file`;
}

export function getPage(bookId: number, pageNumber: number): Promise<BookPage> {
  return request<BookPage>(`/books/${bookId}/pages/${pageNumber}`);
}

export function deleteBook(bookId: number): Promise<{ ok: boolean }> {
  return request<{ ok: boolean }>(`/books/${bookId}`, { method: "DELETE" });
}

export function reExtractBook(bookId: number): Promise<Book> {
  return request<Book>(`/books/${bookId}/re-extract`, { method: "POST" });
}

// ---------------------------------------------------------------------------
// Translation
// ---------------------------------------------------------------------------

export function translateSelection(
  body: { book_id: number; text: string; type: SelectionType },
  signal?: AbortSignal
): Promise<TranslateResult> {
  return request<TranslateResult>("/translate", { method: "POST", json: body, signal });
}

export function translateAdhoc(body: {
  text: string;
  direction?: "auto" | Direction;
}): Promise<TranslateResult> {
  return request<TranslateResult>("/translate/adhoc", { method: "POST", json: body });
}

// ---------------------------------------------------------------------------
// Vocabulary
// ---------------------------------------------------------------------------

export function createVocabulary(body: {
  word: string;
  translation: string;
  direction: Direction;
  book_id?: number | null;
  context?: string | null;
}): Promise<{ id: number; status: VocabStatus; flashcard_id: number }> {
  return request("/vocabulary", { method: "POST", json: body });
}

export function listVocabulary(params: { status?: VocabStatus; q?: string } = {}): Promise<VocabItem[]> {
  const query = new URLSearchParams();
  if (params.status) query.set("status", params.status);
  if (params.q) query.set("q", params.q);
  const suffix = query.toString() ? `?${query.toString()}` : "";
  return request<VocabItem[]>(`/vocabulary${suffix}`);
}

export function updateVocabulary(vocabId: number, status: VocabStatus): Promise<{ id: number; status: VocabStatus }> {
  return request(`/vocabulary/${vocabId}`, { method: "PATCH", json: { status } });
}

export function deleteVocabulary(vocabId: number): Promise<{ ok: boolean }> {
  return request(`/vocabulary/${vocabId}`, { method: "DELETE" });
}

// ---------------------------------------------------------------------------
// Flashcards
// ---------------------------------------------------------------------------

export function dueFlashcards(): Promise<FlashcardDue[]> {
  return request<FlashcardDue[]>("/flashcards/due");
}

export function reviewFlashcard(cardId: number, rating: Rating): Promise<FlashcardReviewResult> {
  return request<FlashcardReviewResult>(`/flashcards/${cardId}/review`, {
    method: "POST",
    json: { rating },
  });
}

// ---------------------------------------------------------------------------
// Learn
// ---------------------------------------------------------------------------

export function getDaily(): Promise<DailyPayload> {
  return request<DailyPayload>("/learn/daily");
}

export function completeDailyTask(task: DailyTask): Promise<DailyPayload> {
  return request<DailyPayload>("/learn/daily/complete", { method: "POST", json: { task } });
}

export function getSpeakingSentences(): Promise<SpeakingSentence[]> {
  return request<SpeakingSentence[]>("/learn/speaking/sentences");
}

export function submitSpeakingAttempt(body: {
  target_sentence: string;
  transcript: string;
  score: number;
}): Promise<SpeakingResult> {
  return request<SpeakingResult>("/learn/speaking/attempt", { method: "POST", json: body });
}

export function getWritingPrompts(): Promise<WritingPrompt[]> {
  return request<WritingPrompt[]>("/learn/writing/prompts");
}

export function checkWriting(body: { prompt: string; text: string }): Promise<WritingResult> {
  return request<WritingResult>("/learn/writing/check", { method: "POST", json: body });
}

export function startQuiz(count = 5): Promise<QuizStart> {
  return request<QuizStart>(`/learn/quiz/start?count=${count}`);
}

export function submitQuiz(answers: number[]): Promise<QuizResult> {
  return request<QuizResult>("/learn/quiz/submit", { method: "POST", json: { answers } });
}

export function getScenarios(): Promise<Scenario[]> {
  return request<Scenario[]>("/learn/conversation/scenarios");
}

export function startConversation(scenario: string): Promise<ConversationStart> {
  return request<ConversationStart>("/learn/conversation/start", {
    method: "POST",
    json: { scenario },
  });
}

export function sendConversationMessage(
  sessionId: number,
  message: string
): Promise<{ session_id: number; reply: string }> {
  return request("/learn/conversation/message", {
    method: "POST",
    json: { session_id: sessionId, message },
  });
}

export function endConversation(sessionId: number): Promise<ConversationEndResult> {
  return request<ConversationEndResult>("/learn/conversation/end", {
    method: "POST",
    json: { session_id: sessionId },
  });
}

// ---------------------------------------------------------------------------
// Practice
// ---------------------------------------------------------------------------

export function getPracticeStats(): Promise<PracticeStats> {
  return request<PracticeStats>("/practice/stats");
}
