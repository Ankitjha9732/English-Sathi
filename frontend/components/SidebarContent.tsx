"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError, createVocabulary, translateSelection, TranslateResult } from "@/lib/api";
import { cn } from "@/lib/utils";
import { CheckIcon, XIcon } from "@/components/Icons";

export interface ReaderSelection {
  text: string;
  type: "word" | "sentence";
  excerpt: string;
}

interface SidebarContentProps {
  bookId: number;
  bookLanguage: string;
  selection: ReaderSelection | null;
  onClose?: () => void;
}

function SkeletonLine({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-full bg-line/80", className ?? "h-4 w-full")} />;
}

function translationErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 429 || error.code === "RATE_LIMITED") {
      return "You've hit today's free translation limit. Try again tomorrow.";
    }
    if (error.status === 404 || error.code === "TRANSLATION_NOT_FOUND") {
      return "Couldn't find a translation for this text.";
    }
    if (error.status === 502 || error.code === "TRANSLATION_FAILED") {
      return "Translation service is temporarily unavailable.";
    }
    if (error.status === 0 || error.code === "NETWORK_ERROR") {
      return "Network error. Check your connection.";
    }
    return error.message;
  }
  return "Translation failed. Please try again.";
}

export default function SidebarContent({
  bookId,
  bookLanguage,
  selection,
  onClose,
}: SidebarContentProps) {
  const queryClient = useQueryClient();
  const direction = bookLanguage === "en" ? "en-hi" : "hi-en";
  const [querySelection, setQuerySelection] = useState<ReaderSelection | null>(selection);
  const [savedKey, setSavedKey] = useState("");
  const key = selection ? `${selection.type}:${selection.text}` : "";

  // Debounce the selection by 300ms before sending it to the translation API.
  useEffect(() => {
    if (!selection) {
      setQuerySelection(null);
      return;
    }
    const timer = setTimeout(() => setQuerySelection(selection), 300);
    return () => clearTimeout(timer);
  }, [selection]);

  useEffect(() => {
    setSavedKey("");
    saveMutation.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const pending =
    !!selection &&
    (!querySelection ||
      querySelection.text !== selection.text ||
      querySelection.type !== selection.type);

  const translationQuery = useQuery<TranslateResult>({
    queryKey: ["translate", bookId, direction, querySelection?.type, querySelection?.text],
    queryFn: ({ signal }) =>
      translateSelection(
        { book_id: bookId, text: querySelection!.text, type: querySelection!.type },
        signal
      ),
    enabled: !!querySelection,
    staleTime: Infinity,
    gcTime: 10 * 60 * 1000,
    retry: false,
  });

  const saveMutation = useMutation({
    mutationFn: () => {
      if (!selection || !translationQuery.data) throw new Error("Nothing to save yet");
      return createVocabulary({
        word: selection.text,
        translation: translationQuery.data.translation,
        direction: translationQuery.data.direction,
        book_id: bookId,
        context: selection.excerpt || null,
      });
    },
    onSuccess: () => {
      setSavedKey(key);
      queryClient.invalidateQueries({ queryKey: ["vocabulary"] });
      queryClient.invalidateQueries({ queryKey: ["flashcards-due"] });
    },
  });

  const data = !pending && translationQuery.data ? translationQuery.data : null;
  const loading =
    pending || (!!querySelection && (translationQuery.isLoading || translationQuery.isFetching));
  const error = !pending && !loading ? translationQuery.error : null;
  const isHindiTarget = direction === "en-hi";
  const saved = savedKey !== "" && savedKey === key;

  return (
    <div
      className="flex h-full min-h-0 flex-1 flex-col bg-surface"
      data-reader-sidebar="true"
    >
      {/* Fixed header */}
      <div className="flex shrink-0 items-start justify-between gap-3 border-b border-line px-5 py-4">
        <div className="min-w-0">
          <p className="label">Translator</p>
          <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-2 px-3 py-1 text-xs font-medium text-ink">
            <span className={cn(direction === "hi-en" && "font-hindi")}>
              {direction === "en-hi" ? "English" : "हिंदी"}
            </span>
            <span className="text-accent" aria-hidden="true">
              →
            </span>
            <span className={cn(direction === "en-hi" && "font-hindi")}>
              {direction === "en-hi" ? "हिंदी" : "English"}
            </span>
          </div>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="pill pill-outline !p-2"
            aria-label="Close translator"
          >
            <XIcon className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Scrollable body */}
      <div className="scroll-soft min-h-0 flex-1 overflow-y-auto px-5 py-5">
        {!selection ? (
          <div className="flex h-full min-h-[260px] flex-col items-center justify-center text-center">
            <div className="relative grid h-16 w-16 place-items-center rounded-2xl bg-accent-soft">
              <span className="font-serif text-2xl text-accent">A</span>
              <span className="absolute -bottom-1.5 -right-1.5 grid h-7 w-7 place-items-center rounded-full border-2 border-surface bg-ink font-hindi text-xs font-semibold text-white">
                अ
              </span>
            </div>
            <p className="mt-5 font-serif text-lg tracking-tight text-ink">
              Select a word or sentence
            </p>
            <p className="mt-1.5 max-w-[230px] text-sm leading-relaxed text-muted">
              Highlight any text in the book and its translation will appear here. You can save it
              as a vocabulary word for later.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-1.5">
              <span className="chip">Tap or drag</span>
              <span className="chip">Instant meaning</span>
              <span className="chip">Save to review</span>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="rounded-2xl border border-line bg-surface-2 p-4">
              <p className="label">
                {selection.type === "word" ? "Selected word" : "Selected sentence"}
              </p>
              <p className="mt-1.5 break-words text-[15px] font-medium leading-relaxed text-ink [overflow-wrap:anywhere]">
                {selection.text}
              </p>
            </div>

            {loading ? (
              <div className="space-y-3 px-1" aria-label="Loading translation">
                <SkeletonLine className="h-3 w-20" />
                <SkeletonLine className="h-8 w-3/5" />
                <SkeletonLine className="h-4 w-2/5" />
                <SkeletonLine className="h-16 w-full !rounded-2xl" />
              </div>
            ) : error ? (
              <div
                className="rounded-2xl border border-danger/25 bg-danger/5 p-4 text-sm text-danger"
                role="alert"
              >
                <p>{translationErrorMessage(error)}</p>
                <button
                  type="button"
                  onClick={() => translationQuery.refetch()}
                  className="pill pill-outline mt-3 !px-3 !py-1.5 text-xs !text-ink"
                >
                  Retry
                </button>
              </div>
            ) : data ? (
              <div className="space-y-4">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="label">Translation</p>
                    {data.cached && (
                      <span className="chip !py-0.5 !text-[10px] font-normal text-muted">
                        cached
                      </span>
                    )}
                  </div>
                  <p
                    className={cn(
                      "mt-2 break-words text-[28px] font-semibold leading-tight text-ink [overflow-wrap:anywhere]",
                      isHindiTarget ? "font-hindi" : "font-serif tracking-tight"
                    )}
                  >
                    {data.translation}
                  </p>
                  {data.pronunciation && (
                    <p className="mt-1.5 text-sm text-muted">/{data.pronunciation}/</p>
                  )}
                </div>

                {data.part_of_speech && (
                  <span className="chip border-transparent bg-accent-soft text-accent">
                    {data.part_of_speech}
                  </span>
                )}

                {data.example && (
                  <div className="rounded-2xl border border-line bg-surface-2 p-4">
                    <p className="label">Example</p>
                    <p className="mt-1.5 font-reader text-[15px] italic leading-relaxed text-ink">
                      {data.example}
                    </p>
                  </div>
                )}
              </div>
            ) : null}
          </div>
        )}
      </div>

      {/* Fixed footer */}
      {selection && (
        <div className="shrink-0 border-t border-line bg-surface p-4">
          {saveMutation.error && (
            <p className="mb-2 text-xs text-danger" role="alert">
              {saveMutation.error instanceof Error
                ? saveMutation.error.message
                : "Could not save the word."}
            </p>
          )}
          <button
            type="button"
            className={cn(
              "w-full !py-2.5",
              saved ? "pill pill-outline" : "pill pill-primary"
            )}
            disabled={!data || loading || saved || saveMutation.isPending}
            onClick={() => saveMutation.mutate()}
          >
            {saved ? (
              <>
                <CheckIcon className="h-4 w-4 text-success" />
                Saved to vocabulary
              </>
            ) : saveMutation.isPending ? (
              "Saving…"
            ) : (
              "Save to vocabulary"
            )}
          </button>
        </div>
      )}
    </div>
  );
}
