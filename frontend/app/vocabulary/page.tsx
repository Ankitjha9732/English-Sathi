"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { deleteVocabulary, listVocabulary, updateVocabulary, VocabStatus } from "@/lib/api";
import { cn, formatDate } from "@/lib/utils";
import PageShell from "@/components/PageShell";
import { SearchIcon, TrashIcon } from "@/components/Icons";

type StatusFilter = "all" | VocabStatus;

const FILTERS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "new", label: "New" },
  { value: "learning", label: "Learning" },
  { value: "known", label: "Known" },
];

const STATUS_META: Record<VocabStatus, { label: string; className: string }> = {
  new: { label: "New", className: "bg-accent-soft text-[#B93A0E]" },
  learning: { label: "Learning", className: "bg-[#FEF3C7] text-[#92400E]" },
  known: { label: "Known", className: "bg-success/10 text-[#047857]" },
};

export default function VocabularyPage() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [search, setSearch] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);

  const vocabQuery = useQuery({ queryKey: ["vocabulary"], queryFn: () => listVocabulary() });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: VocabStatus }) =>
      updateVocabulary(id, status),
    onSuccess: () => {
      setActionError(null);
      queryClient.invalidateQueries({ queryKey: ["vocabulary"] });
      queryClient.invalidateQueries({ queryKey: ["flashcards-due"] });
    },
    onError: (error) =>
      setActionError(error instanceof Error ? error.message : "Could not update the word"),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteVocabulary,
    onSuccess: () => {
      setActionError(null);
      queryClient.invalidateQueries({ queryKey: ["vocabulary"] });
      queryClient.invalidateQueries({ queryKey: ["flashcards-due"] });
    },
    onError: (error) =>
      setActionError(error instanceof Error ? error.message : "Could not delete the word"),
  });

  const items = vocabQuery.data ?? [];

  const counts = useMemo(() => {
    const base: Record<StatusFilter, number> = { all: items.length, new: 0, learning: 0, known: 0 };
    for (const item of items) base[item.status] += 1;
    return base;
  }, [items]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return items.filter((item) => {
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (!query) return true;
      return (
        item.word.toLowerCase().includes(query) || item.translation.toLowerCase().includes(query)
      );
    });
  }, [items, statusFilter, search]);

  return (
    <PageShell>
      <div className="canvas">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-xl">
            <p className="label">Saved words</p>
            <h1 className="display mt-2 text-[clamp(2.2rem,5vw,3.25rem)] text-ink">Vocabulary</h1>
            <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">
              Words and sentences you saved while reading. Review them as flashcards or mark what
              you know.
            </p>
          </div>
          {items.length > 0 && (
            <span className="chip w-fit shrink-0 font-medium">
              <span className="text-ink">{items.length}</span>{" "}
              {items.length === 1 ? "word" : "words"}
            </span>
          )}
        </div>

        <div className="mt-7 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by status">
            {FILTERS.map((filter) => {
              const active = statusFilter === filter.value;
              return (
                <button
                  key={filter.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setStatusFilter(filter.value)}
                  className={cn(
                    "pill !px-3.5 !py-1.5 text-xs",
                    active
                      ? "pill-primary"
                      : "pill-outline !text-muted hover:!text-ink"
                  )}
                >
                  {filter.label}
                  <span className={cn("text-[11px]", active ? "text-white/60" : "text-muted/70")}>
                    {counts[filter.value]}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:max-w-xs">
            <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              className="input !rounded-full !py-2.5 !pl-10"
              placeholder="Search words or translations"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search vocabulary"
            />
          </div>
        </div>

        {actionError && (
          <p
            className="mt-4 rounded-2xl border border-danger/25 bg-danger/5 px-4 py-3 text-sm text-[#B91C1C]"
            role="alert"
          >
            {actionError}
          </p>
        )}

        <div className="mt-5">
          {vocabQuery.isLoading ? (
            <div className="space-y-3" aria-label="Loading vocabulary">
              {[0, 1, 2].map((item) => (
                <div key={item} className="rounded-2xl border border-line bg-surface p-4">
                  <div className="h-4 w-1/3 animate-pulse rounded-full bg-surface-2" />
                  <div className="mt-3 h-3 w-1/2 animate-pulse rounded-full bg-surface-2" />
                  <div className="mt-3 h-3 w-1/4 animate-pulse rounded-full bg-surface-2" />
                </div>
              ))}
            </div>
          ) : vocabQuery.error ? (
            <div
              className="rounded-2xl border border-danger/25 bg-danger/5 p-5 text-sm text-[#B91C1C]"
              role="alert"
            >
              <p>
                {vocabQuery.error instanceof Error
                  ? vocabQuery.error.message
                  : "Could not load vocabulary."}
              </p>
              <button
                type="button"
                className="pill pill-outline mt-3 !py-1.5 text-xs !text-ink"
                onClick={() => vocabQuery.refetch()}
              >
                Try again
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-[24px] border border-dashed border-line bg-surface-2/70 px-6 py-14 text-center">
              <p className="display text-3xl text-ink">No words saved yet</p>
              <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted">
                Open a book, highlight a word or sentence, and press &ldquo;Save to vocabulary&rdquo;
                from the translator panel.
              </p>
              <Link href="/library" className="pill pill-primary mt-5">
                Go to library
              </Link>
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-[24px] border border-line bg-surface-2/70 px-6 py-10 text-center text-sm text-muted">
              No words match your filters.
            </div>
          ) : (
            <ul className="space-y-3">
              {filtered.map((item) => (
                <li
                  key={item.id}
                  className="card !p-4 transition-colors hover:border-ink/10"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={cn(
                            "break-words font-serif text-lg font-medium tracking-tight text-ink [overflow-wrap:anywhere]",
                            item.direction === "hi-en" && "font-hindi"
                          )}
                        >
                          {item.word}
                        </span>
                        <span className="chip !py-0.5 !text-[10px] font-normal uppercase tracking-wide text-muted">
                          {item.direction === "en-hi" ? "EN → HI" : "HI → EN"}
                        </span>
                        <span
                          className={cn(
                            "chip !py-0.5 border-transparent !text-[10px]",
                            STATUS_META[item.status].className
                          )}
                        >
                          {STATUS_META[item.status].label}
                        </span>
                      </div>
                      <p
                        className={cn(
                          "mt-1.5 break-words text-[15px] leading-relaxed text-ink [overflow-wrap:anywhere]",
                          item.direction === "en-hi" && "font-hindi"
                        )}
                      >
                        {item.translation}
                      </p>
                      {item.context && (
                        <p className="mt-2 line-clamp-2 font-reader text-[13px] italic leading-relaxed text-muted">
                          {item.context}
                        </p>
                      )}
                      <p className="mt-2 text-[11px] text-muted">
                        Saved {formatDate(item.created_at)}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <select
                        aria-label={`Status for ${item.word}`}
                        className="h-9 rounded-full border border-line bg-surface-2 py-1.5 pl-3.5 pr-3 text-xs font-medium text-ink outline-none transition-colors hover:bg-line/40 focus:border-accent focus:ring-2 focus:ring-accent/20"
                        value={item.status}
                        disabled={
                          statusMutation.isPending && statusMutation.variables?.id === item.id
                        }
                        onChange={(event) =>
                          statusMutation.mutate({
                            id: item.id,
                            status: event.target.value as VocabStatus,
                          })
                        }
                      >
                        <option value="new">New</option>
                        <option value="learning">Learning</option>
                        <option value="known">Known</option>
                      </select>
                      <button
                        type="button"
                        className="grid h-9 w-9 place-items-center rounded-full border border-line bg-white text-muted transition-colors hover:border-danger/30 hover:bg-danger/5 hover:text-[#B91C1C] disabled:cursor-not-allowed disabled:opacity-40"
                        disabled={
                          deleteMutation.isPending && deleteMutation.variables === item.id
                        }
                        aria-label={`Delete ${item.word}`}
                        title="Delete word"
                        onClick={() => {
                          if (window.confirm(`Remove "${item.word}" from vocabulary?`)) {
                            deleteMutation.mutate(item.id);
                          }
                        }}
                      >
                        <TrashIcon className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </PageShell>
  );
}
