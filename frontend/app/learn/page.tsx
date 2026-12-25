"use client";

import { ComponentType, SVGProps, useEffect, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  completeDailyTask,
  createVocabulary,
  DailyTask,
  dueFlashcards,
  getDaily,
  getPracticeStats,
} from "@/lib/api";
import { cn } from "@/lib/utils";
import { speak } from "@/lib/speech";
import PageShell from "@/components/PageShell";
import CountUp from "@/components/reactbits/CountUp";
import {
  ArrowUpRightIcon,
  CheckIcon,
  FlameIcon,
  HelpCircleIcon,
  LayersIcon,
  MessageCircleIcon,
  MicIcon,
  PenLineIcon,
  SparklesIcon,
  VolumeIcon,
} from "@/components/Icons";

interface PracticeLink {
  href: string;
  title: string;
  description: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
}

const PRACTICE_LINKS: PracticeLink[] = [
  {
    href: "/learn/speaking",
    title: "Speaking",
    description: "Read sentences aloud and get instant feedback on what you said.",
    icon: MicIcon,
  },
  {
    href: "/learn/writing",
    title: "Writing",
    description: "Write short answers and get gentle corrections.",
    icon: PenLineIcon,
  },
  {
    href: "/learn/flashcards",
    title: "Flashcards",
    description: "Review saved words with spaced repetition.",
    icon: LayersIcon,
  },
  {
    href: "/learn/quiz",
    title: "Quiz",
    description: "Test yourself with quick multiple-choice questions.",
    icon: HelpCircleIcon,
  },
  {
    href: "/learn/conversation",
    title: "Conversation",
    description: "Roleplay real-life situations with a patient coach.",
    icon: MessageCircleIcon,
  },
];

const TYPE_LABELS: Record<string, string> = {
  speaking: "Speaking",
  writing: "Writing",
  quiz: "Quiz",
  conversation: "Conversation",
};

export default function LearnPage() {
  const queryClient = useQueryClient();
  const dailyQuery = useQuery({ queryKey: ["daily"], queryFn: getDaily });
  const statsQuery = useQuery({ queryKey: ["practice-stats"], queryFn: getPracticeStats });
  const dueQuery = useQuery({ queryKey: ["flashcards-due"], queryFn: dueFlashcards });
  const [savedWord, setSavedWord] = useState(false);

  const daily = dailyQuery.data;

  useEffect(() => {
    setSavedWord(false);
  }, [daily?.word.word]);

  const completeMutation = useMutation({
    mutationFn: (task: DailyTask) => completeDailyTask(task),
    onSuccess: (data) => {
      queryClient.setQueryData(["daily"], data);
      queryClient.invalidateQueries({ queryKey: ["practice-stats"] });
    },
  });

  const saveWordMutation = useMutation({
    mutationFn: () => {
      if (!daily) throw new Error("Daily word is not ready yet");
      return createVocabulary({
        word: daily.word.word,
        translation: daily.word.translation,
        direction: "en-hi",
      });
    },
    onSuccess: () => {
      setSavedWord(true);
      queryClient.invalidateQueries({ queryKey: ["vocabulary"] });
      queryClient.invalidateQueries({ queryKey: ["flashcards-due"] });
    },
  });

  const doneFor = (task: DailyTask) => !!daily?.done[task];
  const pendingTask = completeMutation.isPending ? completeMutation.variables : undefined;

  const doneButton = (task: DailyTask) => (
    <button
      type="button"
      className={cn(
        "mt-2.5 w-full !py-2 text-xs",
        doneFor(task) ? "pill pill-outline" : "pill pill-primary"
      )}
      disabled={doneFor(task) || pendingTask === task}
      onClick={() => completeMutation.mutate(task)}
    >
      {doneFor(task) ? (
        <>
          <CheckIcon className="h-3.5 w-3.5 text-[#047857]" />
          Completed
        </>
      ) : pendingTask === task ? (
        "Marking…"
      ) : (
        "Mark as done"
      )}
    </button>
  );

  if (dailyQuery.isLoading) {
    return (
      <PageShell>
        <div className="canvas">
          <div className="h-3 w-16 animate-pulse rounded-full bg-surface-2" />
          <div className="mt-3 h-10 w-64 animate-pulse rounded-full bg-surface-2" />
          <div className="mt-8 grid gap-4 lg:grid-cols-[1fr_300px]">
            <div className="grid gap-4 md:grid-cols-3">
              {[0, 1, 2].map((item) => (
                <div key={item} className="h-64 animate-pulse rounded-2xl bg-surface-2" />
              ))}
            </div>
            <div className="h-56 animate-pulse rounded-2xl bg-surface-2" />
          </div>
        </div>
      </PageShell>
    );
  }

  if (dailyQuery.error || !daily) {
    return (
      <PageShell>
        <div className="canvas">
          <div className="mx-auto max-w-md py-10 text-center">
            <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-accent-soft text-[#B93A0E]">
              <SparklesIcon className="h-7 w-7" />
            </span>
            <h1 className="display mt-5 text-3xl text-ink">
              Could not load today&apos;s plan
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              {dailyQuery.error instanceof Error
                ? dailyQuery.error.message
                : "Please try again."}
            </p>
            <button
              type="button"
              className="pill pill-primary mt-5"
              onClick={() => dailyQuery.refetch()}
            >
              Try again
            </button>
          </div>
        </div>
      </PageShell>
    );
  }

  const dueCount = dueQuery.data?.length ?? 0;
  const stats = statsQuery.data;
  const promptHref =
    daily.prompt.kind === "speaking"
      ? `/learn/speaking?prompt=${encodeURIComponent(daily.prompt.prompt)}`
      : `/learn/writing?prompt=${encodeURIComponent(daily.prompt.prompt)}`;

  const doneChip = (
    <span className="chip !py-0.5 border-transparent bg-success/10 !text-[10px] text-[#047857]">
      <CheckIcon className="h-3 w-3" /> Done
    </span>
  );

  return (
    <PageShell>
      <div className="canvas">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-xl">
            <p className="label">Learn</p>
            <h1 className="display mt-2 text-[clamp(2.2rem,5vw,3.25rem)] text-ink">
              Daily Practice
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">
              A little practice every day — reading, speaking, writing and real-life conversations.
            </p>
          </div>
          <span className="chip w-fit shrink-0 border-transparent bg-accent-soft font-medium text-[#B93A0E]">
            <FlameIcon className="h-3.5 w-3.5" />
            {daily.streak_days} day{daily.streak_days === 1 ? "" : "s"} streak
          </span>
        </div>

        <div className="mt-8 grid gap-5 lg:grid-cols-[1fr_292px] lg:gap-6">
          {/* Today's plan */}
          <section aria-label="Today's plan" className="min-w-0">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="label">Today&apos;s plan</p>
                <h2 className="display mt-1.5 text-3xl text-ink">
                  {daily.tasks_done} of 3 done
                </h2>
              </div>
              <div className="flex gap-1.5" aria-hidden="true">
                {[0, 1, 2].map((index) => (
                  <span
                    key={index}
                    className={cn(
                      "h-2 w-9 rounded-full transition-colors",
                      index < daily.tasks_done ? "bg-accent" : "bg-line"
                    )}
                  />
                ))}
              </div>
            </div>

            {daily.all_done && (
              <div className="mt-4 flex items-center gap-2 rounded-2xl border border-success/20 bg-success/10 px-4 py-2.5 text-sm text-[#047857]">
                <CheckIcon className="h-4 w-4 shrink-0" />
                All done for today! Your streak is {daily.streak_days}{" "}
                {daily.streak_days === 1 ? "day" : "days"}.
              </div>
            )}

            <div className="mt-5 grid gap-4 md:grid-cols-3">
              {/* Word of the day */}
              <article className="card flex flex-col !bg-surface-2 !p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="label">Word of the day</p>
                  {daily.done.word && doneChip}
                </div>
                <p className="mt-3 break-words font-serif text-[30px] font-medium leading-none tracking-tight text-ink [overflow-wrap:anywhere]">
                  {daily.word.word}
                </p>
                <p className="mt-2 text-xs text-muted">
                  /{daily.word.pronunciation}/ · {daily.word.part_of_speech}
                </p>
                <p className="mt-2.5 font-hindi text-lg font-medium leading-snug text-ink">
                  {daily.word.translation}
                </p>
                <p className="mt-2 flex-1 font-reader text-sm italic leading-relaxed text-muted">
                  {daily.word.example}
                </p>
                <div className="flex flex-wrap gap-2 pt-4">
                  <button
                    type="button"
                    className="pill pill-outline !px-3 !py-1.5 text-xs"
                    onClick={() => speak(daily.word.word)}
                  >
                    <VolumeIcon className="h-3.5 w-3.5" />
                    Listen
                  </button>
                  <button
                    type="button"
                    className="pill pill-outline !px-3 !py-1.5 text-xs"
                    disabled={savedWord || saveWordMutation.isPending}
                    onClick={() => saveWordMutation.mutate()}
                  >
                    {savedWord
                      ? "Saved"
                      : saveWordMutation.isPending
                        ? "Saving…"
                        : "Save word"}
                  </button>
                </div>
                {doneButton("word")}
              </article>

              {/* Sentence of the day */}
              <article className="card flex flex-col !bg-surface-2 !p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="label">Sentence of the day</p>
                  {daily.done.sentence && doneChip}
                </div>
                <p className="mt-3 font-reader text-[17px] leading-relaxed text-ink">
                  {daily.sentence.english}
                </p>
                <p className="mt-2 flex-1 font-hindi text-sm leading-relaxed text-muted">
                  {daily.sentence.hindi}
                </p>
                <div className="flex flex-wrap gap-2 pt-4">
                  <button
                    type="button"
                    className="pill pill-outline !px-3 !py-1.5 text-xs"
                    onClick={() => speak(daily.sentence.english)}
                  >
                    <VolumeIcon className="h-3.5 w-3.5" />
                    Listen
                  </button>
                </div>
                {doneButton("sentence")}
              </article>

              {/* Daily prompt */}
              <article className="card flex flex-col !bg-surface-2 !p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="label">Practice prompt</p>
                  <div className="flex items-center gap-1.5">
                    <span className="chip !py-0.5 border-transparent bg-accent-soft !text-[10px] text-[#B93A0E]">
                      {daily.prompt.kind === "speaking" ? "Speaking" : "Writing"}
                    </span>
                    {daily.done.prompt && doneChip}
                  </div>
                </div>
                <p className="mt-3 text-[15px] font-medium leading-relaxed text-ink">
                  {daily.prompt.prompt}
                </p>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">
                  {daily.prompt.hint}
                </p>
                <Link
                  href={promptHref}
                  className="pill pill-outline mt-4 w-full !py-1.5 text-xs"
                >
                  {daily.prompt.kind === "speaking"
                    ? "Open speaking practice"
                    : "Open writing coach"}
                </Link>
                {doneButton("prompt")}
              </article>
            </div>

            {completeMutation.error && (
              <p className="mt-3 text-sm text-[#B91C1C]" role="alert">
                {completeMutation.error instanceof Error
                  ? completeMutation.error.message
                  : "Could not update your daily plan."}
              </p>
            )}
          </section>

          {/* Streak card */}
          <aside className="card flex flex-col justify-between !border-accent/20 !bg-accent-soft">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="label !text-[#B93A0E]">Current streak</p>
                <p className="display mt-2 text-6xl text-ink">
                  <CountUp to={daily.streak_days} duration={1.2} />
                </p>
                <p className="mt-1.5 text-sm font-medium text-ink">
                  {daily.streak_days === 1 ? "day in a row" : "days in a row"}
                </p>
              </div>
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-surface text-[#B93A0E] shadow-sm">
                <FlameIcon className="h-5 w-5" />
              </span>
            </div>
            <div className="mt-6">
              <div className="flex gap-1.5" aria-hidden="true">
                {[0, 1, 2].map((index) => (
                  <span
                    key={index}
                    className={cn(
                      "h-1.5 flex-1 rounded-full",
                      index < daily.tasks_done ? "bg-accent" : "bg-ink/10"
                    )}
                  />
                ))}
              </div>
              <p className="mt-3 text-xs leading-relaxed text-muted">
                Finish all three tasks today to keep the streak alive. A little every day beats a
                lot once a week.
              </p>
            </div>
          </aside>
        </div>
      </div>

      {/* More practice */}
      <section className="mt-8" aria-label="More practice">
        <div className="px-1">
          <p className="label">More practice</p>
          <h2 className="display mt-1.5 text-3xl text-ink">Pick your next five minutes.</h2>
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {PRACTICE_LINKS.map((item) => {
            const ItemIcon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="card group flex flex-col p-5 transition-all duration-300 hover:-translate-y-1 hover:border-ink/15 hover:shadow-soft"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="grid h-10 w-10 place-items-center rounded-[14px] bg-accent-soft text-[#B93A0E]">
                    <ItemIcon className="h-5 w-5" />
                  </span>
                  {item.href === "/learn/flashcards" && dueCount > 0 && (
                    <span className="chip border-transparent bg-accent-soft text-[#B93A0E]">
                      {dueCount} due
                    </span>
                  )}
                </div>
                <h3 className="mt-4 font-serif text-xl font-medium tracking-tight text-ink transition-colors group-hover:text-[#B93A0E]">
                  {item.title}
                </h3>
                <p className="mt-1.5 flex-1 text-sm leading-relaxed text-muted">
                  {item.description}
                </p>
                <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-ink">
                  Open
                  <ArrowUpRightIcon className="h-4 w-4 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Stats snapshot */}
      {stats && stats.total_sessions > 0 && (
        <section className="card mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[14px] bg-surface-2 text-ink">
              <SparklesIcon className="h-5 w-5" />
            </span>
            <div>
              <p className="label">Practice snapshot</p>
              <p className="mt-0.5 text-sm text-ink">
                <span className="font-semibold">{stats.total_sessions}</span> total{" "}
                {stats.total_sessions === 1 ? "session" : "sessions"}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {Object.entries(stats.by_type)
              .filter(([, value]) => value.count > 0)
              .map(([type, value]) => (
                <span key={type} className="chip">
                  <span className="text-ink">{TYPE_LABELS[type] ?? type}</span>
                  {value.count}
                  {value.avg_score !== null && <> · avg {Math.round(value.avg_score)}%</>}
                </span>
              ))}
          </div>
        </section>
      )}
    </PageShell>
  );
}
