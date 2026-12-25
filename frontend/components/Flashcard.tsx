"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { FlashcardDue, Rating } from "@/lib/api";
import { cn } from "@/lib/utils";

interface FlashcardProps {
  card: FlashcardDue;
  onRate: (rating: Rating) => void;
  busy?: boolean;
}

const RATINGS: { value: Rating; label: string; hint: string; className: string }[] = [
  {
    value: "again",
    label: "Again",
    hint: "in 10 min",
    className: "border-danger/25 text-[#B91C1C] hover:bg-danger/5",
  },
  {
    value: "good",
    label: "Good",
    hint: "longer interval",
    className: "border-ink bg-ink text-white hover:bg-black",
  },
  {
    value: "easy",
    label: "Easy",
    hint: "longest interval",
    className: "border-success/25 text-[#047857] hover:bg-success/5",
  },
];

export default function Flashcard({ card, onRate, busy }: FlashcardProps) {
  const [revealed, setRevealed] = useState(false);
  const reduced = useReducedMotion();

  useEffect(() => {
    setRevealed(false);
  }, [card.id]);

  const englishFirst = card.direction === "en-hi";
  const front = englishFirst ? card.word : card.translation;
  const back = englishFirst ? card.translation : card.word;
  const frontLabel = englishFirst ? "English" : "हिंदी";
  const backLabel = englishFirst ? "हिंदी" : "English";
  const frontHindi = !englishFirst;
  const backHindi = englishFirst;

  const toggle = () => setRevealed((prev) => !prev);

  return (
    <div className="mx-auto w-full max-w-lg">
      <div className="[perspective:1400px]">
        <motion.div
          role="button"
          tabIndex={0}
          aria-label={revealed ? "Show the question side" : "Reveal the answer"}
          onClick={toggle}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              toggle();
            }
          }}
          className="relative block h-[320px] w-full cursor-pointer rounded-[24px] [transform-style:preserve-3d] sm:h-[380px]"
          animate={{ rotateY: revealed ? 180 : 0 }}
          transition={{ duration: reduced ? 0 : 0.55, ease: "easeOut" }}
        >
          {/* Front */}
          <div
            className={cn(
              "absolute inset-0 flex flex-col rounded-[24px] border border-line bg-surface p-6 shadow-soft [backface-visibility:hidden] sm:p-8",
              revealed && "pointer-events-none"
            )}
          >
            <div className="flex items-center justify-between">
              <span className="label">{frontLabel}</span>
              <span className="text-xs text-muted">Tap to reveal</span>
            </div>
            <div className="flex flex-1 flex-col items-center justify-center py-6 text-center">
              <p
                className={cn(
                  "break-words text-[clamp(1.9rem,5vw,2.75rem)] font-semibold leading-tight tracking-tight text-ink [overflow-wrap:anywhere]",
                  frontHindi ? "font-hindi" : "font-serif"
                )}
              >
                {front}
              </p>
              {card.context && (
                <p className="mt-5 line-clamp-3 max-w-md font-reader text-sm italic leading-relaxed text-muted">
                  {card.context}
                </p>
              )}
            </div>
            <div className="flex items-center justify-center gap-2 text-[11px] text-muted">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
              Click, tap or press Enter to flip
            </div>
          </div>

          {/* Back */}
          <div
            className={cn(
              "absolute inset-0 flex flex-col rounded-[24px] border border-accent/25 bg-accent-soft p-6 shadow-soft [backface-visibility:hidden] [transform:rotateY(180deg)] sm:p-8",
              !revealed && "pointer-events-none"
            )}
          >
            <div className="flex items-center justify-between">
              <span className="label !text-[#B93A0E]">{backLabel}</span>
              <span className="text-xs text-muted">Answer</span>
            </div>
            <div className="flex flex-1 flex-col items-center justify-center py-6 text-center">
              <p className={cn("text-base text-muted", frontHindi && "font-hindi")}>{front}</p>
              <p
                className={cn(
                  "mt-3 break-words text-[clamp(1.9rem,5vw,2.75rem)] font-semibold leading-tight tracking-tight text-ink [overflow-wrap:anywhere]",
                  backHindi ? "font-hindi" : "font-serif"
                )}
              >
                {back}
              </p>
              {card.context && (
                <p className="mt-5 line-clamp-3 max-w-md font-reader text-sm italic leading-relaxed text-muted">
                  {card.context}
                </p>
              )}
            </div>
            <div className="flex items-center justify-center gap-2 text-[11px] text-muted">
              Rate yourself below to schedule the next review
            </div>
          </div>
        </motion.div>
      </div>

      {revealed && (
        <div className="mt-5 grid grid-cols-3 gap-2.5 sm:gap-3">
          {RATINGS.map((rating) => (
            <button
              key={rating.value}
              type="button"
              disabled={busy}
              onClick={() => onRate(rating.value)}
              className={cn(
                "flex flex-col items-center justify-center rounded-full border px-2 py-2.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 sm:flex-row sm:gap-2",
                rating.className
              )}
            >
              {rating.label}
              <span
                className={cn(
                  "mt-0.5 text-[10px] font-normal sm:mt-0 sm:text-[11px]",
                  rating.value === "good" ? "text-white/70" : "text-muted"
                )}
              >
                {rating.hint}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
