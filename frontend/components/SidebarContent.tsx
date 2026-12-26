"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Languages, RotateCw, X } from "lucide-react";
import { ApiError, createVocabulary, translateSelection, TranslateResult } from "@/lib/api";
import { cn } from "@/lib/utils";

export interface ReaderSelection {
  text: string;
  type: "word" | "sentence";
  excerpt: string;
}

interface SidebarContentProps {
  bookId: number;
  bookLanguage: string;
  selection: ReaderSelection | null;
  variant?: "sidebar" | "sheet";
  onClose?: () => void;
}

function SkeletonLine({ className }: { className?: string }) {
  return (
    <div
      className={cn("animate-pulse rounded-full bg-white/[0.06]", className ?? "h-4 w-full")}
    />
  );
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
  variant = "sidebar",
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
  const isWord = selection?.type === "word";

  return (
    <div
      data-reader-sidebar="true"
      className={cn(
        "flex h-full min-h-0 flex-1 flex-col bg-reader-panel",
        variant === "sidebar" && "overflow-hidden rounded-[22px] border border-white/[0.08]"
      )}
    >
      <div className="flex shrink-0 items-start justify-between gap-3 border-b border-white/[0.08] px-5 py-4">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-reader-accent">
            Translator
          </p>
          <div className="mt-2 inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-reader-text">
            <span className={cn(direction === "hi-en" && "font-reader-hindi")}>
              {direction === "en-hi" ? "English" : "हिंदी"}
            </span>
            <span className="text-reader-accent" aria-hidden="true">
              →
            </span>
            <span className={cn(direction === "en-hi" && "font-reader-hindi")}>
              {direction === "en-hi" ? "हिंदी" : "English"}
            </span>
          </div>
        </div>
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close translator"
            title="Close translator"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-white/[0.08] bg-reader-panel text-reader-muted transition-colors hover:bg-reader-panel-2 hover:text-reader-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-reader-accent"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      <div className="reader-scroll min-h-0 flex-1 overflow-y-auto p-5">
        {!selection ? (
          <div className="flex h-full min-h-[240px] flex-col items-center justify-center px-3 text-center">
            <span className="grid h-14 w-14 place-items-center rounded-2xl border border-reader-accent/25 bg-reader-accent/10 text-reader-accent">
              <Languages className="h-6 w-6" aria-hidden="true" />
            </span>
            <p className="mt-4 font-reader-serif text-lg font-medium text-reader-text">
              Select a word or sentence
            </p>
            <p className="mt-1.5 max-w-[230px] text-[13px] leading-relaxed text-reader-muted">
              Tap a word or highlight a sentence in the book to see its meaning here.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-reader-muted">
                {isWord ? "Word" : "Sentence"}
              </p>
              <p className="mt-1.5 break-words font-reader-serif text-[20px] font-medium leading-snug text-reader-text [overflow-wrap:anywhere]">
                {selection.text}
              </p>
            </div>

            {loading ? (
              <div className="space-y-3 px-1" aria-label="Loading translation">
                <SkeletonLine className="h-3 w-20" />
                <SkeletonLine className="h-9 w-3/5" />
                <SkeletonLine className="h-4 w-2/5" />
                <SkeletonLine className="h-20 w-full !rounded-xl" />
              </div>
            ) : error ? (
              <div
                className="rounded-xl border border-reader-danger/30 bg-reader-danger/10 p-4 text-sm text-reader-danger"
                role="alert"
              >
                <p className="break-words">{translationErrorMessage(error)}</p>
                <button
                  type="button"
                  onClick={() => translationQuery.refetch()}
                  className="mt-3 inline-flex h-10 items-center gap-2 rounded-xl border border-reader-danger/30 bg-black/10 px-3.5 text-xs font-semibold text-reader-danger transition-colors hover:bg-reader-danger/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-reader-accent"
                >
                  <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Retry
                </button>
              </div>
            ) : data ? (
              isWord ? (
                <div className="space-y-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-reader-accent">
                        Meaning
                      </p>
                      {data.part_of_speech ? (
                        <span className="rounded-full border border-reader-accent/25 bg-reader-accent/10 px-2.5 py-0.5 text-[11px] font-medium text-reader-accent">
                          {data.part_of_speech}
                        </span>
                      ) : null}
                      {data.cached ? (
                        <span className="rounded-full border border-white/[0.08] bg-white/[0.04] px-2 py-0.5 text-[10px] font-medium text-reader-muted">
                          cached
                        </span>
                      ) : null}
                    </div>
                    <p
                      className={cn(
                        "mt-2 break-words text-[30px] font-semibold leading-[1.2] text-reader-text [overflow-wrap:anywhere]",
                        isHindiTarget ? "font-reader-hindi" : "font-reader-serif"
                      )}
                    >
                      {data.translation}
                    </p>
                    {data.pronunciation ? (
                      <p className="mt-2 break-words font-reader-serif text-sm italic text-reader-muted">
                        /{data.pronunciation}/
                      </p>
                    ) : null}
                  </div>

                  {data.example ? (
                    <div className="rounded-xl bg-white/[0.04] p-3.5">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-reader-muted">
                        Example
                      </p>
                      <p className="mt-1.5 break-words font-reader-serif text-[15px] italic leading-relaxed text-reader-text/90 [overflow-wrap:anywhere]">
                        {data.example}
                      </p>
                    </div>
                  ) : null}
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-reader-accent">
                        Translation
                      </p>
                      {data.cached ? (
                        <span className="rounded-full border border-white/[0.08] bg-white/[0.04] px-2 py-0.5 text-[10px] font-medium text-reader-muted">
                          cached
                        </span>
                      ) : null}
                    </div>
                    <p
                      className={cn(
                        "mt-2 break-words text-[24px] font-medium leading-[1.45] text-reader-text [overflow-wrap:anywhere]",
                        isHindiTarget ? "font-reader-hindi" : "font-reader-serif"
                      )}
                    >
                      {data.translation}
                    </p>
                    {data.pronunciation ? (
                      <p className="mt-2 break-words font-reader-serif text-sm italic text-reader-muted">
                        /{data.pronunciation}/
                      </p>
                    ) : null}
                  </div>

                  {data.example ? (
                    <div className="rounded-xl bg-white/[0.04] p-3.5">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-reader-muted">
                        Example
                      </p>
                      <p className="mt-1.5 break-words font-reader-serif text-[15px] italic leading-relaxed text-reader-text/90 [overflow-wrap:anywhere]">
                        {data.example}
                      </p>
                    </div>
                  ) : null}
                </div>
              )
            ) : null}
          </div>
        )}
      </div>

      {selection ? (
        <div className="shrink-0 border-t border-white/[0.08] bg-reader-panel p-4">
          {saveMutation.error ? (
            <p className="mb-2 break-words text-xs text-reader-danger" role="alert">
              {saveMutation.error instanceof Error
                ? saveMutation.error.message
                : "Could not save the word."}
            </p>
          ) : null}
          <button
            type="button"
            className={cn(
              "inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-reader-accent focus-visible:ring-offset-2 focus-visible:ring-offset-reader-panel disabled:cursor-not-allowed disabled:opacity-50",
              saved
                ? "border border-reader-success/30 bg-reader-success/10 text-reader-success"
                : "bg-reader-accent text-white hover:bg-reader-accent-2"
            )}
            disabled={!data || loading || saved || saveMutation.isPending}
            onClick={() => saveMutation.mutate()}
          >
            {saved ? (
              <>
                <Check className="h-4 w-4" aria-hidden="true" strokeWidth={2.5} />
                Saved
              </>
            ) : saveMutation.isPending ? (
              "Saving…"
            ) : (
              "Save to vocabulary"
            )}
          </button>
        </div>
      ) : null}
    </div>
  );
}
