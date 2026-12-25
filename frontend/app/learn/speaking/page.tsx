"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  completeDailyTask,
  getSpeakingSentences,
  submitSpeakingAttempt,
} from "@/lib/api";
import { speak } from "@/lib/speech";
import { cn } from "@/lib/utils";
import PageShell from "@/components/PageShell";
import CountUp from "@/components/reactbits/CountUp";
import {
  ArrowLeftIcon,
  CheckIcon,
  ChevronRightIcon,
  MicIcon,
  VolumeIcon,
  XIcon,
} from "@/components/Icons";

type RecognitionResultEvent = {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
};

type Recognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: RecognitionResultEvent) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
};

function createRecognition(): Recognition | null {
  if (typeof window === "undefined") return null;
  const extended = window as unknown as {
    SpeechRecognition?: new () => Recognition;
    webkitSpeechRecognition?: new () => Recognition;
  };
  const Ctor = extended.SpeechRecognition ?? extended.webkitSpeechRecognition;
  if (!Ctor) return null;
  return new Ctor();
}

function normalizeWord(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9']/g, "");
}

export default function SpeakingPage() {
  const queryClient = useQueryClient();
  const sentencesQuery = useQuery({
    queryKey: ["speaking-sentences"],
    queryFn: getSpeakingSentences,
    staleTime: Infinity,
  });

  const [index, setIndex] = useState(0);
  const [transcript, setTranscript] = useState("");
  const [listening, setListening] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [dailyPrompt, setDailyPrompt] = useState<string | null>(null);
  const [promptDone, setPromptDone] = useState(false);
  const recognitionRef = useRef<Recognition | null>(null);

  useEffect(() => {
    setSpeechSupported(createRecognition() !== null);
    const prompt = new URLSearchParams(window.location.search).get("prompt");
    if (prompt) setDailyPrompt(prompt);
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const sentences = sentencesQuery.data ?? [];
  const sentence = sentences[index];

  const selectSentence = (nextIndex: number) => {
    recognitionRef.current?.stop();
    setListening(false);
    setIndex(nextIndex);
    setTranscript("");
    setError(null);
    attemptMutation.reset();
  };

  const attemptMutation = useMutation({
    mutationFn: (payload: { target: string; transcript: string }) =>
      submitSpeakingAttempt({
        target_sentence: payload.target,
        transcript: payload.transcript,
        score: 0.5,
      }),
    onSuccess: () => {
      setPromptDone(true);
      queryClient.invalidateQueries({ queryKey: ["practice-stats"] });
      completeDailyTask("prompt")
        .then((daily) => queryClient.setQueryData(["daily"], daily))
        .catch(() => undefined);
    },
    onError: (err) =>
      setError(err instanceof Error ? err.message : "Could not check your attempt"),
  });

  const toggleListening = () => {
    if (listening) {
      recognitionRef.current?.stop();
      return;
    }
    const recognition = createRecognition();
    if (!recognition) {
      setSpeechSupported(false);
      return;
    }
    setError(null);
    recognition.lang = "en-US";
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event) => {
      let text = "";
      for (let i = 0; i < event.results.length; i += 1) {
        const alternative = event.results[i]?.[0];
        if (alternative?.transcript) text += `${alternative.transcript} `;
      }
      setTranscript(text.trim());
    };
    recognition.onerror = (event) => {
      setError(
        event.error === "not-allowed"
          ? "Microphone permission was denied. Allow mic access or type what you said below."
          : "Voice input had a problem. You can type what you said below instead."
      );
    };
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    try {
      recognition.start();
      setListening(true);
    } catch {
      setError("Could not start the microphone. Please try again.");
    }
  };

  const submitAttempt = () => {
    if (!sentence || !transcript.trim()) return;
    recognitionRef.current?.stop();
    setError(null);
    attemptMutation.reset();
    attemptMutation.mutate({ target: sentence.english, transcript: transcript.trim() });
  };

  const markPromptDone = async () => {
    try {
      const daily = await completeDailyTask("prompt");
      queryClient.setQueryData(["daily"], daily);
      setPromptDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not mark the prompt as done");
    }
  };

  const result = attemptMutation.data;
  const missingSet = result ? new Set(result.missing_words.map(normalizeWord)) : new Set<string>();
  const wordChips =
    result && sentence
      ? sentence.english
          .split(/\s+/)
          .map((word) => word.replace(/^[^A-Za-z0-9']+|[^A-Za-z0-9']+$/g, ""))
          .filter(Boolean)
          .map((word) => ({ word, ok: !missingSet.has(normalizeWord(word)) }))
      : [];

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
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="max-w-xl">
            <p className="label">Speaking</p>
            <h1 className="display mt-2 text-[clamp(2.2rem,5vw,3.25rem)] text-ink">
              Speaking Practice
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">
              Listen to the sentence, repeat it aloud, and see how close you got.
            </p>
          </div>
          {sentence && (
            <span className="chip shrink-0 font-medium">
              Sentence {index + 1} of {sentences.length}
            </span>
          )}
        </div>

        {dailyPrompt && (
          <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-accent/20 bg-accent-soft p-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="label !text-[#B93A0E]">Today&apos;s speaking prompt</p>
              <p className="mt-1.5 text-[15px] font-medium leading-relaxed text-ink">
                {dailyPrompt}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted">
                Speak your answer aloud, then mark it done. Use the sentence drills below to sharpen
                your pronunciation.
              </p>
            </div>
            <button
              type="button"
              className={cn(
                "pill shrink-0 !py-1.5 text-xs",
                promptDone ? "pill-outline" : "pill-primary"
              )}
              disabled={promptDone}
              onClick={markPromptDone}
            >
              {promptDone ? (
                <>
                  <CheckIcon className="h-3.5 w-3.5 text-[#047857]" /> Done
                </>
              ) : (
                "Mark done"
              )}
            </button>
          </div>
        )}

        {sentencesQuery.isLoading ? (
          <div className="mt-6 space-y-4" aria-label="Loading sentences">
            <div className="h-36 animate-pulse rounded-2xl bg-surface-2" />
            <div className="h-64 animate-pulse rounded-2xl bg-surface-2" />
          </div>
        ) : sentencesQuery.error ? (
          <div
            className="mt-6 rounded-2xl border border-danger/25 bg-danger/5 p-5 text-sm text-[#B91C1C]"
            role="alert"
          >
            <p>
              {sentencesQuery.error instanceof Error
                ? sentencesQuery.error.message
                : "Could not load speaking sentences."}
            </p>
            <button
              type="button"
              className="pill pill-outline mt-3 !py-1.5 text-xs !text-ink"
              onClick={() => sentencesQuery.refetch()}
            >
              Try again
            </button>
          </div>
        ) : sentence ? (
          <>
            {/* Sentence card */}
            <section className="card mt-6 !bg-surface-2" aria-label="Sentence to practise">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  className="pill pill-primary !px-3.5 !py-1.5 text-xs"
                  onClick={() => speak(sentence.english)}
                >
                  <VolumeIcon className="h-3.5 w-3.5" />
                  Listen
                </button>
                <button
                  type="button"
                  className="pill pill-outline !px-3.5 !py-1.5 text-xs"
                  onClick={() => selectSentence((index + 1) % sentences.length)}
                  disabled={sentences.length <= 1}
                >
                  Next sentence
                  <ChevronRightIcon className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  className="pill pill-outline !px-3.5 !py-1.5 text-xs"
                  onClick={() => selectSentence(Math.floor(Math.random() * sentences.length))}
                  disabled={sentences.length <= 1}
                >
                  Shuffle
                </button>
              </div>
              <p className="mt-5 break-words font-serif text-[clamp(1.5rem,3.4vw,2rem)] font-medium leading-snug tracking-tight text-ink [overflow-wrap:anywhere]">
                {sentence.english}
              </p>
              <p className="mt-2.5 font-hindi text-sm leading-relaxed text-muted">
                {sentence.hindi}
              </p>
            </section>

            {/* Mic card */}
            <section className="card mt-4 flex flex-col items-center text-center" aria-label="Your spoken sentence">
              <p className="label">Your spoken sentence</p>

              <div className="relative mt-5">
                {listening && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 animate-pulse-ring rounded-full bg-accent/40"
                  />
                )}
                <button
                  type="button"
                  onClick={toggleListening}
                  disabled={!speechSupported}
                  aria-label={listening ? "Stop listening" : "Start speaking"}
                  aria-pressed={listening}
                  className={cn(
                    "relative grid h-16 w-16 place-items-center rounded-full text-white shadow-soft transition-all duration-200 hover:scale-105 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:scale-100",
                    listening ? "bg-accent" : "bg-ink hover:bg-black"
                  )}
                >
                  <MicIcon className="h-6 w-6" />
                </button>
              </div>

              <p className="mt-4 text-sm font-medium text-ink">
                {listening
                  ? "Listening… speak clearly"
                  : speechSupported
                    ? "Tap the mic and read the sentence aloud"
                    : "Voice input isn't supported in this browser"}
              </p>
              <p className="mt-1 text-xs text-muted">
                {speechSupported
                  ? "Or type what you said below."
                  : "Type what you said below instead."}
              </p>

              <textarea
                className="input mt-4 min-h-[96px] w-full resize-y !rounded-2xl text-left"
                value={transcript}
                onChange={(event) => setTranscript(event.target.value)}
                placeholder="Press the mic and read the sentence aloud, or type what you said here."
                aria-label="Your spoken sentence"
              />

              {error && (
                <p className="mt-2 w-full text-left text-sm text-[#B91C1C]" role="alert">
                  {error}
                </p>
              )}

              <button
                type="button"
                className="pill pill-primary mt-4 w-full sm:w-auto sm:!px-6"
                disabled={!transcript.trim() || attemptMutation.isPending}
                onClick={submitAttempt}
              >
                {attemptMutation.isPending ? "Checking…" : "Check my speaking"}
              </button>
            </section>

            {/* Result card */}
            {result && (
              <section className="card mt-4 !border-accent/25" aria-label="Speaking result">
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <p className="label">Your score</p>
                    <p className="display mt-1 text-5xl text-ink">
                      <CountUp to={Math.round(result.score_percent)} duration={1} />%
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-muted">
                      <span className="font-semibold text-ink">{result.matched_words}</span> of{" "}
                      {result.total_words} words matched
                    </p>
                  </div>
                </div>

                <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-line">
                  <div
                    className="h-full rounded-full bg-accent transition-all duration-500"
                    style={{ width: `${Math.max(4, Math.round(result.score_percent))}%` }}
                  />
                </div>

                <p className="mt-4 text-sm leading-relaxed text-ink">{result.feedback}</p>

                {wordChips.length > 0 && (
                  <div className="mt-5">
                    <p className="label">Word by word</p>
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {wordChips.map((chip, chipIndex) => (
                        <span
                          key={`${chip.word}-${chipIndex}`}
                          className={cn(
                            "chip border-transparent !py-1",
                            chip.ok
                              ? "bg-success/10 text-[#047857]"
                              : "bg-danger/10 text-[#B91C1C]"
                          )}
                        >
                          {chip.ok ? (
                            <CheckIcon className="h-3 w-3" />
                          ) : (
                            <XIcon className="h-3 w-3" />
                          )}
                          {chip.word}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  className="pill pill-outline mt-5"
                  onClick={() => {
                    setTranscript("");
                    setError(null);
                    attemptMutation.reset();
                  }}
                >
                  Try again
                </button>
              </section>
            )}
          </>
        ) : (
          <p className="mt-8 rounded-2xl border border-dashed border-line bg-surface-2/70 px-6 py-10 text-center text-sm text-muted">
            No speaking sentences are available right now.
          </p>
        )}
      </div>
    </PageShell>
  );
}
