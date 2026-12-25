"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { QuizResult, QuizStart, startQuiz, submitQuiz } from "@/lib/api";
import { cn } from "@/lib/utils";
import PageShell from "@/components/PageShell";
import CountUp from "@/components/reactbits/CountUp";
import {
  ArrowLeftIcon,
  CheckIcon,
  HelpCircleIcon,
  XIcon,
} from "@/components/Icons";

function BackToLearn() {
  return (
    <Link
      href="/learn"
      className="inline-flex items-center gap-1.5 rounded-full px-1 py-1 text-sm font-medium text-muted transition-colors hover:text-ink"
    >
      <ArrowLeftIcon className="h-4 w-4" />
      Learn
    </Link>
  );
}

export default function QuizPage() {
  const queryClient = useQueryClient();
  const [quiz, setQuiz] = useState<QuizStart | null>(null);
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [result, setResult] = useState<QuizResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const startMutation = useMutation({
    mutationFn: () => startQuiz(5),
    onMutate: () => setError(null),
    onSuccess: (data) => {
      setQuiz(data);
      setCurrent(0);
      setAnswers({});
      setResult(null);
    },
    onError: (err) => setError(err instanceof Error ? err.message : "Could not start the quiz"),
  });

  const submitMutation = useMutation({
    mutationFn: (list: number[]) => submitQuiz(list),
    onMutate: () => setError(null),
    onSuccess: (data) => {
      setResult(data);
      queryClient.invalidateQueries({ queryKey: ["vocabulary"] });
      queryClient.invalidateQueries({ queryKey: ["practice-stats"] });
    },
    onError: (err) => setError(err instanceof Error ? err.message : "Could not submit the quiz"),
  });

  const startNew = () => {
    setQuiz(null);
    setResult(null);
    setAnswers({});
    setCurrent(0);
    startMutation.mutate();
  };

  if (result) {
    const resultHeading =
      result.score >= 70 ? "Nicely done." : result.score >= 40 ? "Getting there." : "Keep going.";

    return (
      <PageShell width="narrow">
        <BackToLearn />
        <div className="canvas mt-3">
          <div className="max-w-xl">
            <p className="label">Quiz results</p>
            <h1 className="display mt-2 text-[clamp(2.2rem,5vw,3.25rem)] text-ink">
              {resultHeading}
            </h1>
          </div>

          <div className="card mt-6 !bg-surface-2">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="label">Score</p>
                <p className="display mt-1 text-5xl text-ink">
                  <CountUp to={Math.round(result.score)} duration={1} />%
                </p>
              </div>
              <p className="text-right text-sm text-muted">
                <span className="font-semibold text-ink">{result.correct}</span> of {result.total}{" "}
                correct
              </p>
            </div>
            <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-line">
              <div
                className={cn(
                  "h-full rounded-full transition-all duration-500",
                  result.score >= 70
                    ? "bg-success"
                    : result.score >= 40
                      ? "bg-accent"
                      : "bg-danger"
                )}
                style={{ width: `${Math.max(4, Math.round(result.score))}%` }}
              />
            </div>
          </div>

          <ul className="mt-4 space-y-3">
            {result.results.map((item, index) => (
              <li
                key={index}
                className={cn(
                  "rounded-2xl border bg-surface p-4",
                  item.is_correct ? "border-success/25" : "border-danger/25"
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-medium leading-relaxed text-ink">{item.prompt}</p>
                  <span
                    className={cn(
                      "chip shrink-0 border-transparent !py-0.5 !text-[10px]",
                      item.is_correct
                        ? "bg-success/10 text-[#047857]"
                        : "bg-danger/10 text-[#B91C1C]"
                    )}
                  >
                    {item.is_correct ? (
                      <>
                        <CheckIcon className="h-3 w-3" /> Correct
                      </>
                    ) : (
                      <>
                        <XIcon className="h-3 w-3" /> Wrong
                      </>
                    )}
                  </span>
                </div>
                <p className="mt-2 text-sm text-muted">
                  Your answer:{" "}
                  <span
                    className={cn(
                      "font-medium",
                      item.is_correct ? "text-ink" : "text-[#B91C1C]"
                    )}
                  >
                    {item.your_answer ?? "Not answered"}
                  </span>
                </p>
                {!item.is_correct && (
                  <p className="mt-1 text-sm text-muted">
                    Correct answer:{" "}
                    <span className="font-medium text-ink">{item.correct_answer}</span>
                  </p>
                )}
              </li>
            ))}
          </ul>

          {error && (
            <p className="mt-3 text-sm text-[#B91C1C]" role="alert">
              {error}
            </p>
          )}

          <div className="mt-6 flex flex-wrap gap-2">
            <button
              type="button"
              className="pill pill-primary"
              onClick={startNew}
              disabled={startMutation.isPending}
            >
              {startMutation.isPending ? "Preparing…" : "Play again"}
            </button>
            <Link href="/learn" className="pill pill-outline">
              Back to Learn
            </Link>
          </div>
        </div>
      </PageShell>
    );
  }

  if (!quiz) {
    return (
      <PageShell width="narrow">
        <BackToLearn />
        <div className="canvas mt-3">
          <div className="mx-auto max-w-lg py-6 text-center">
            <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-accent-soft text-[#B93A0E]">
              <HelpCircleIcon className="h-7 w-7" />
            </span>
            <p className="label mt-5">Vocabulary quiz</p>
            <h1 className="display mt-2 text-[clamp(2.2rem,5vw,3.25rem)] text-ink">
              Five quick questions.
            </h1>
            <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted sm:text-base">
              Multiple-choice questions from the words you saved. If you have fewer than four saved
              words, starter words are used instead.
            </p>
            <button
              type="button"
              className="pill pill-primary mt-6 !px-6"
              onClick={startNew}
              disabled={startMutation.isPending}
            >
              {startMutation.isPending ? "Preparing quiz…" : "Start quiz"}
            </button>
            {error && (
              <p className="mt-3 text-sm text-[#B91C1C]" role="alert">
                {error}
              </p>
            )}
          </div>
        </div>
      </PageShell>
    );
  }

  const question = quiz.questions[current];
  const selected = question ? answers[question.index] : undefined;
  const isLast = current === quiz.questions.length - 1;

  const handleNext = () => {
    if (isLast) {
      const list = quiz.questions.map((item) => answers[item.index] ?? -1);
      submitMutation.mutate(list);
    } else {
      setCurrent((value) => value + 1);
    }
  };

  return (
    <PageShell width="narrow">
      <BackToLearn />
      <div className="canvas mt-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="label">Quiz</p>
            <h1 className="display mt-2 text-3xl text-ink">Choose the best answer.</h1>
          </div>
          <p className="text-xs text-muted">
            Question <span className="font-semibold text-ink">{current + 1}</span> of {quiz.total}
          </p>
        </div>

        {quiz.source === "starter" && (
          <p className="mt-4 rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3 text-xs leading-relaxed text-[#92400E]">
            Starter words are being used. Save vocabulary from your reading to get personalised
            quizzes.
          </p>
        )}

        <div className="mt-5 h-1.5 w-full overflow-hidden rounded-full bg-line">
          <div
            className="h-full rounded-full bg-accent transition-all duration-300"
            style={{ width: `${Math.round(((current + 1) / quiz.total) * 100)}%` }}
          />
        </div>

        {question && (
          <div className="mt-6">
            <p className="font-serif text-[clamp(1.4rem,3vw,1.9rem)] font-medium leading-snug tracking-tight text-ink">
              {question.prompt}
            </p>

            <div className="mt-5 space-y-2.5" role="group" aria-label="Answer options">
              {question.options.map((option, optionIndex) => {
                const isSelected = selected === optionIndex;
                return (
                  <button
                    key={optionIndex}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() =>
                      setAnswers((prev) => ({ ...prev, [question.index]: optionIndex }))
                    }
                    className={cn(
                      "flex w-full items-center gap-3 rounded-full border px-4 py-2.5 text-left text-sm transition-colors sm:px-5 sm:py-3",
                      isSelected
                        ? "border-accent bg-accent-soft text-ink ring-2 ring-accent/20"
                        : "border-line bg-white text-ink hover:border-accent/40 hover:bg-surface-2"
                    )}
                  >
                    <span
                      className={cn(
                        "grid h-7 w-7 shrink-0 place-items-center rounded-full border text-xs font-semibold",
                        isSelected
                          ? "border-ink bg-ink text-white"
                          : "border-line text-muted"
                      )}
                    >
                      {String.fromCharCode(65 + optionIndex)}
                    </span>
                    <span
                      className={cn(
                        "break-words [overflow-wrap:anywhere]",
                        /[\u0900-\u097F]/.test(option) && "font-hindi"
                      )}
                    >
                      {option}
                    </span>
                  </button>
                );
              })}
            </div>

            {error && (
              <p className="mt-3 text-sm text-[#B91C1C]" role="alert">
                {error}
              </p>
            )}

            <div className="mt-6 flex items-center justify-between gap-3">
              <button
                type="button"
                className="pill pill-outline"
                disabled={current === 0}
                onClick={() => setCurrent((value) => Math.max(0, value - 1))}
              >
                Back
              </button>
              <button
                type="button"
                className="pill pill-primary"
                disabled={selected === undefined || submitMutation.isPending}
                onClick={handleNext}
              >
                {isLast
                  ? submitMutation.isPending
                    ? "Submitting…"
                    : "Submit answers"
                  : "Next question"}
              </button>
            </div>
          </div>
        )}
      </div>
    </PageShell>
  );
}
