"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { dueFlashcards, FlashcardDue, Rating, reviewFlashcard } from "@/lib/api";
import Flashcard from "@/components/Flashcard";
import PageShell from "@/components/PageShell";
import CountUp from "@/components/reactbits/CountUp";
import { ArrowLeftIcon, LayersIcon } from "@/components/Icons";

type Counts = Record<Rating, number>;
const EMPTY_COUNTS: Counts = { again: 0, good: 0, easy: 0 };

export default function FlashcardsPage() {
  const queryClient = useQueryClient();
  const dueQuery = useQuery({ queryKey: ["flashcards-due"], queryFn: dueFlashcards });

  const [session, setSession] = useState<FlashcardDue[] | null>(null);
  const [index, setIndex] = useState(0);
  const [counts, setCounts] = useState<Counts>(EMPTY_COUNTS);
  const [summary, setSummary] = useState<{ reviewed: number; counts: Counts } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    if (dueQuery.data && session === null && !summary) {
      setSession(dueQuery.data);
    }
  }, [dueQuery.data, session, summary]);

  const rateMutation = useMutation({
    mutationFn: ({ id, rating }: { id: number; rating: Rating }) => reviewFlashcard(id, rating),
    onSuccess: (_data, variables) => {
      setError(null);
      const nextCounts = { ...counts, [variables.rating]: counts[variables.rating] + 1 };
      setCounts(nextCounts);
      const total = session?.length ?? 0;
      if (index + 1 >= total) {
        setSummary({ reviewed: total, counts: nextCounts });
        setSession(null);
        setIndex(0);
        setCounts(EMPTY_COUNTS);
        queryClient.invalidateQueries({ queryKey: ["flashcards-due"] });
        queryClient.invalidateQueries({ queryKey: ["vocabulary"] });
        queryClient.invalidateQueries({ queryKey: ["practice-stats"] });
      } else {
        setIndex(index + 1);
      }
    },
    onError: (err) => setError(err instanceof Error ? err.message : "Could not save your review"),
  });

  const checkAgain = async () => {
    setError(null);
    setSummary(null);
    setIndex(0);
    setCounts(EMPTY_COUNTS);
    setChecking(true);
    try {
      const res = await dueQuery.refetch();
      const list = res.data ?? [];
      if (list.length === 0) {
        setNotice(
          "No cards are due right now. Come back a little later, or save more words while reading."
        );
        setSession([]);
      } else {
        setNotice(null);
        setSession(list);
      }
    } finally {
      setChecking(false);
    }
  };

  let body: React.ReactNode;

  if (summary) {
    body = (
      <div className="mx-auto max-w-md text-center">
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-accent-soft text-[#B93A0E]">
          <LayersIcon className="h-7 w-7" />
        </span>
        <p className="label mt-5">Session complete</p>
        <p className="display mt-1 text-6xl text-ink">
          <CountUp to={summary.reviewed} duration={1} />
        </p>
        <p className="mt-1 text-sm text-muted">
          {summary.reviewed === 1 ? "card reviewed" : "cards reviewed"}
        </p>
        <div className="mt-5 grid grid-cols-3 gap-2.5">
          <div className="rounded-2xl border border-danger/15 bg-danger/5 p-3">
            <p className="font-serif text-2xl font-semibold text-[#B91C1C]">
              {summary.counts.again}
            </p>
            <p className="text-xs text-muted">Again</p>
          </div>
          <div className="rounded-2xl border border-accent/15 bg-accent-soft p-3">
            <p className="font-serif text-2xl font-semibold text-[#B93A0E]">
              {summary.counts.good}
            </p>
            <p className="text-xs text-muted">Good</p>
          </div>
          <div className="rounded-2xl border border-success/15 bg-success/5 p-3">
            <p className="font-serif text-2xl font-semibold text-[#047857]">
              {summary.counts.easy}
            </p>
            <p className="text-xs text-muted">Easy</p>
          </div>
        </div>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <button type="button" className="pill pill-primary" onClick={checkAgain}>
            Check for more due cards
          </button>
          <Link href="/learn" className="pill pill-outline">
            Back to Learn
          </Link>
        </div>
      </div>
    );
  } else if (checking) {
    body = (
      <div className="mx-auto h-[320px] max-w-lg animate-pulse rounded-[24px] border border-line bg-surface-2 sm:h-[380px]" />
    );
  } else if (dueQuery.isLoading && session === null) {
    body = (
      <div className="mx-auto h-[320px] max-w-lg animate-pulse rounded-[24px] border border-line bg-surface-2 sm:h-[380px]" />
    );
  } else if (dueQuery.error && session === null) {
    body = (
      <div
        className="rounded-2xl border border-danger/25 bg-danger/5 p-5 text-sm text-[#B91C1C]"
        role="alert"
      >
        <p>
          {dueQuery.error instanceof Error
            ? dueQuery.error.message
            : "Could not load flashcards."}
        </p>
        <button
          type="button"
          className="pill pill-outline mt-3 !py-1.5 text-xs !text-ink"
          onClick={() => dueQuery.refetch()}
        >
          Try again
        </button>
      </div>
    );
  } else if (session && session.length > 0) {
    const card = session[index];
    body = (
      <div className="mx-auto max-w-lg">
        <div className="flex items-center justify-between text-xs text-muted">
          <span>
            Card <span className="font-semibold text-ink">{index + 1}</span> of {session.length}
          </span>
          <span>
            <span className="font-semibold text-ink">
              {counts.again + counts.good + counts.easy}
            </span>{" "}
            reviewed
          </span>
        </div>
        <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-line">
          <div
            className="h-full rounded-full bg-accent transition-all duration-300"
            style={{ width: `${Math.round((index / session.length) * 100)}%` }}
          />
        </div>
        <div className="mt-6">
          <Flashcard
            key={card.id}
            card={card}
            busy={rateMutation.isPending}
            onRate={(rating) => rateMutation.mutate({ id: card.id, rating })}
          />
        </div>
        {error && (
          <p className="mt-3 text-center text-sm text-[#B91C1C]" role="alert">
            {error}
          </p>
        )}
        <p className="mt-5 text-center text-xs text-muted">
          Rate yourself honestly — the schedule adjusts to what you remember.
        </p>
      </div>
    );
  } else {
    body = (
      <div className="mx-auto max-w-md text-center">
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-accent-soft text-[#B93A0E]">
          <LayersIcon className="h-7 w-7" />
        </span>
        <h2 className="display mt-5 text-3xl text-ink">No flashcards due right now</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          {notice ??
            "Save words while reading and they will appear here for review when due."}
        </p>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <Link href="/library" className="pill pill-primary">
            Go to library
          </Link>
          <button type="button" className="pill pill-outline" onClick={checkAgain}>
            Check again
          </button>
        </div>
      </div>
    );
  }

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
          <p className="label">Review</p>
          <h1 className="display mt-2 text-[clamp(2.2rem,5vw,3.25rem)] text-ink">Flashcards</h1>
          <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">
            Spaced repetition — review each card when it is due and rate how well you remembered
            it.
          </p>
        </div>
        <div className="mt-8">{body}</div>
      </div>
    </PageShell>
  );
}
