"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  checkWriting,
  completeDailyTask,
  getWritingPrompts,
  WritingResult,
} from "@/lib/api";
import PageShell from "@/components/PageShell";
import { ArrowLeftIcon, PenLineIcon } from "@/components/Icons";

export default function WritingPage() {
  const queryClient = useQueryClient();
  const promptsQuery = useQuery({ queryKey: ["writing-prompts"], queryFn: getWritingPrompts });
  const [prompt, setPrompt] = useState("");
  const [text, setText] = useState("");
  const [result, setResult] = useState<WritingResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (prompt !== "") return;
    const fromUrl = new URLSearchParams(window.location.search).get("prompt");
    if (fromUrl) {
      setPrompt(fromUrl);
      return;
    }
    if (promptsQuery.data && promptsQuery.data.length > 0) {
      setPrompt(promptsQuery.data[0].prompt);
    }
  }, [promptsQuery.data, prompt]);

  const promptOptions = useMemo(() => {
    const list = promptsQuery.data ?? [];
    if (prompt && !list.some((item) => item.prompt === prompt)) {
      return [{ prompt, hint: "" }, ...list];
    }
    return list;
  }, [promptsQuery.data, prompt]);

  const selectedPrompt = promptOptions.find((item) => item.prompt === prompt);
  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;

  const checkMutation = useMutation({
    mutationFn: () => checkWriting({ prompt: prompt.trim() || "Free writing", text: text.trim() }),
    onMutate: () => {
      setError(null);
      setResult(null);
    },
    onSuccess: (data) => {
      setResult(data);
      queryClient.invalidateQueries({ queryKey: ["practice-stats"] });
      completeDailyTask("prompt")
        .then((daily) => queryClient.setQueryData(["daily"], daily))
        .catch(() => undefined);
    },
    onError: (err) =>
      setError(err instanceof Error ? err.message : "Could not check your writing"),
  });

  const scoreLabel =
    result && result.score >= 8
      ? "Strong answer"
      : result && result.score >= 5
        ? "Good start"
        : "Keep practising";

  return (
    <PageShell width="narrow">
      <Link
        href="/learn"
        className="inline-flex items-center gap-1.5 rounded-full px-1 py-1 text-sm font-medium text-muted transition-colors hover:text-ink"
      >
        <ArrowLeftIcon className="h-4 w-4" />
        Learn
      </Link>

      <div className="canvas mt-3">
        <div className="max-w-xl">
          <p className="label">Writing</p>
          <h1 className="display mt-2 text-[clamp(2.2rem,5vw,3.25rem)] text-ink">
            Writing Practice
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">
            Write a short answer, then get a corrected version and simple suggestions.
          </p>
        </div>

        <section className="card mt-7 !bg-surface-2" aria-label="Writing editor">
          <label htmlFor="writing-prompt" className="label">
            Prompt
          </label>
          {promptsQuery.isLoading ? (
            <div className="mt-2 h-12 animate-pulse rounded-[14px] bg-line/60" />
          ) : (
            <select
              id="writing-prompt"
              className="input mt-2 !bg-white"
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
            >
              {promptOptions.map((option) => (
                <option key={option.prompt} value={option.prompt}>
                  {option.prompt}
                </option>
              ))}
            </select>
          )}
          {selectedPrompt?.hint && (
            <p className="mt-2 text-xs leading-relaxed text-muted">Hint: {selectedPrompt.hint}</p>
          )}

          <div className="mt-5">
            <label htmlFor="writing-text" className="label">
              Your writing
            </label>
            <textarea
              id="writing-text"
              className="input mt-2 min-h-[220px] resize-y !rounded-2xl !bg-white font-reader text-base leading-relaxed"
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder="Write your answer in English here…"
            />
          </div>

          {error && (
            <p className="mt-3 text-sm text-[#B91C1C]" role="alert">
              {error}
            </p>
          )}

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-muted">
              <span className="font-semibold text-ink">{wordCount}</span>{" "}
              {wordCount === 1 ? "word" : "words"}
            </p>
            <button
              type="button"
              className="pill pill-primary !px-5"
              disabled={!text.trim() || checkMutation.isPending}
              onClick={() => checkMutation.mutate()}
            >
              <PenLineIcon className="h-4 w-4" />
              {checkMutation.isPending ? "Checking…" : "Check my writing"}
            </button>
          </div>
        </section>

        {checkMutation.isPending && (
          <div className="mt-5 h-48 animate-pulse rounded-2xl border border-line bg-surface-2" />
        )}

        {result && (
          <section className="card mt-5 !border-accent/25" aria-label="Writing feedback">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-accent-soft">
                  <span className="display text-2xl leading-none text-[#B93A0E]">
                    {result.score}
                    <span className="font-sans text-[11px] font-medium text-muted">/10</span>
                  </span>
                </span>
                <div>
                  <p className="label">Feedback</p>
                  <p className="mt-0.5 text-sm font-medium text-ink">{scoreLabel}</p>
                </div>
              </div>
              <span className="chip">
                {result.source === "llm" ? "AI coach feedback" : "Instant feedback"}
              </span>
            </div>

            <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-line">
              <div
                className="h-full rounded-full bg-accent transition-all duration-500"
                style={{ width: `${Math.max(4, Math.round(result.score * 10))}%` }}
              />
            </div>

            <p className="mt-4 text-sm leading-relaxed text-ink">{result.feedback}</p>

            {result.suggestions.length > 0 && (
              <div className="mt-5">
                <p className="label">Suggestions</p>
                <ul className="mt-2.5 space-y-2">
                  {result.suggestions.map((suggestion, index) => (
                    <li
                      key={index}
                      className="flex gap-2.5 rounded-[14px] border border-line bg-surface-2 px-3.5 py-2.5 text-sm leading-relaxed text-ink"
                    >
                      <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-accent-soft text-[10px] font-semibold text-[#B93A0E]">
                        {index + 1}
                      </span>
                      <span>{suggestion}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mt-5">
              <p className="label">Suggested version</p>
              <div className="mt-2 whitespace-pre-wrap rounded-2xl border border-line bg-surface-2 p-4 font-reader text-[15px] leading-relaxed text-ink">
                {result.corrected}
              </div>
            </div>

            <button
              type="button"
              className="pill pill-outline mt-5"
              onClick={() => {
                setText("");
                setResult(null);
                setError(null);
              }}
            >
              Write another
            </button>
          </section>
        )}
      </div>
    </PageShell>
  );
}
