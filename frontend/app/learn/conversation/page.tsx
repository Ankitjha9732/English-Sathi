"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ConversationEndResult,
  endConversation,
  getScenarios,
  sendConversationMessage,
  startConversation,
} from "@/lib/api";
import { cn } from "@/lib/utils";
import Navbar from "@/components/Navbar";
import PageShell from "@/components/PageShell";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowUpRightIcon,
  CheckIcon,
  MessageCircleIcon,
} from "@/components/Icons";

type ChatMessage = { role: "assistant" | "user"; content: string };

type ActiveChat = {
  sessionId: number;
  scenarioId: string;
  title: string;
  usesLlm: boolean;
  messages: ChatMessage[];
};

export default function ConversationPage() {
  const queryClient = useQueryClient();
  const scenariosQuery = useQuery({
    queryKey: ["conversation-scenarios"],
    queryFn: getScenarios,
    staleTime: Infinity,
  });

  const [active, setActive] = useState<ActiveChat | null>(null);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [ending, setEnding] = useState(false);
  const [endResult, setEndResult] = useState<ConversationEndResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const messagesRef = useRef<HTMLDivElement>(null);

  const startMutation = useMutation({
    mutationFn: startConversation,
    onMutate: () => setListError(null),
    onSuccess: (data) => {
      setActive({
        sessionId: data.session_id,
        scenarioId: data.scenario,
        title: data.title,
        usesLlm: data.uses_llm,
        messages: [{ role: "assistant", content: data.reply }],
      });
      setEndResult(null);
      setInput("");
      setError(null);
    },
    onError: (err) =>
      setListError(err instanceof Error ? err.message : "Could not start the conversation"),
  });

  useEffect(() => {
    const node = messagesRef.current;
    if (!node) return;
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    node.scrollTo({ top: node.scrollHeight, behavior: reduced ? "auto" : "smooth" });
  }, [active?.messages.length, sending]);

  const send = async (event: FormEvent) => {
    event.preventDefault();
    const text = input.trim();
    if (!text || !active || sending || endResult) return;
    setSending(true);
    setError(null);
    setInput("");
    setActive((prev) =>
      prev ? { ...prev, messages: [...prev.messages, { role: "user", content: text }] } : prev
    );
    try {
      const res = await sendConversationMessage(active.sessionId, text);
      setActive((prev) =>
        prev
          ? {
              ...prev,
              messages: [...prev.messages, { role: "assistant", content: res.reply }],
            }
          : prev
      );
    } catch (err) {
      setActive((prev) => {
        if (!prev) return prev;
        const messages = [...prev.messages];
        const last = messages[messages.length - 1];
        if (last && last.role === "user" && last.content === text) messages.pop();
        return { ...prev, messages };
      });
      setInput((current) => (current ? current : text));
      setError(err instanceof Error ? err.message : "Message could not be sent");
    } finally {
      setSending(false);
    }
  };

  const finish = async () => {
    if (!active || ending || endResult) return;
    setEnding(true);
    setError(null);
    try {
      const res = await endConversation(active.sessionId);
      setEndResult(res);
      queryClient.invalidateQueries({ queryKey: ["practice-stats"] });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not end the conversation");
    } finally {
      setEnding(false);
    }
  };

  const reset = () => {
    setActive(null);
    setEndResult(null);
    setInput("");
    setError(null);
    setSending(false);
    setEnding(false);
  };

  if (active) {
    return (
      <div className="flex h-[100dvh] w-full flex-col overflow-hidden bg-bg">
        <Navbar />
        <div className="mx-auto flex min-h-0 w-full max-w-[1000px] flex-1 px-4 pb-4 pt-4">
          <div className="flex min-h-0 w-full flex-col overflow-hidden rounded-[24px] border border-line bg-surface shadow-sm">
            {/* Chat header */}
            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
              <div className="flex min-w-0 items-center gap-2 sm:gap-3">
                <button
                  type="button"
                  className="pill pill-outline !p-2"
                  onClick={reset}
                  aria-label="Back to scenarios"
                  title="Back to scenarios"
                >
                  <ArrowLeftIcon className="h-4 w-4" />
                </button>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink">{active.title}</p>
                  <p className="text-[11px] text-muted">Roleplay conversation</p>
                </div>
              </div>
              <button
                type="button"
                className="pill pill-outline !py-1.5 text-xs hover:border-danger/30 hover:bg-danger/5 hover:text-[#B91C1C]"
                onClick={finish}
                disabled={ending || sending || !!endResult}
              >
                {ending ? "Ending…" : "End conversation"}
              </button>
            </div>

            {!active.usesLlm && (
              <p className="shrink-0 border-b border-line bg-surface-2 px-4 py-2 text-[11px] leading-relaxed text-muted sm:px-5">
                Offline coach mode — replies come from a scripted practice flow. Add LLM_API_KEY in
                backend/.env to enable AI replies.
              </p>
            )}

            {/* Messages — the only scrolling region */}
            <div
              ref={messagesRef}
              className="scroll-soft min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-5 sm:px-6"
              aria-live="polite"
            >
              {active.messages.map((message, index) => (
                <div
                  key={index}
                  className={cn(
                    "flex",
                    message.role === "user" ? "justify-end" : "justify-start"
                  )}
                >
                  <div
                    className={cn(
                      "max-w-[85%] whitespace-pre-wrap break-words rounded-[20px] px-4 py-2.5 text-sm leading-relaxed text-ink [overflow-wrap:anywhere]",
                      message.role === "user"
                        ? "rounded-br-md bg-accent-soft"
                        : "rounded-bl-md border border-line bg-surface"
                    )}
                  >
                    {message.content}
                  </div>
                </div>
              ))}
              {sending && (
                <div className="flex justify-start">
                  <div className="animate-pulse rounded-[20px] rounded-bl-md border border-line bg-surface-2 px-4 py-2.5 text-sm text-muted">
                    Coach is typing…
                  </div>
                </div>
              )}
            </div>

            {/* Composer / result — pinned */}
            {endResult ? (
              <div className="scroll-soft max-h-[58%] shrink-0 overflow-y-auto border-t border-line bg-surface-2 p-4 sm:p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="label">Conversation complete</p>
                    <p className="display mt-1 text-4xl text-ink">
                      {endResult.score}
                      <span className="font-sans text-sm font-normal text-muted"> / 10</span>
                    </p>
                  </div>
                  <span className="chip">
                    {endResult.turns} {endResult.turns === 1 ? "reply" : "replies"}
                  </span>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-ink">{endResult.feedback}</p>

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {endResult.strengths.length > 0 && (
                    <div>
                      <p className="label">What went well</p>
                      <ul className="mt-2 space-y-1.5 text-sm leading-relaxed text-ink">
                        {endResult.strengths.map((item, index) => (
                          <li key={index} className="flex gap-2">
                            <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-[#047857]" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {endResult.improvements.length > 0 && (
                    <div>
                      <p className="label">Next steps</p>
                      <ul className="mt-2 space-y-1.5 text-sm leading-relaxed text-ink">
                        {endResult.improvements.map((item, index) => (
                          <li key={index} className="flex gap-2">
                            <ArrowUpRightIcon className="mt-0.5 h-4 w-4 shrink-0 text-[#B93A0E]" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                <div className="mt-5 flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="pill pill-primary"
                    disabled={startMutation.isPending}
                    onClick={() => {
                      const scenarioId = active.scenarioId;
                      reset();
                      startMutation.mutate(scenarioId);
                    }}
                  >
                    Practice again
                  </button>
                  <button type="button" className="pill pill-outline" onClick={reset}>
                    Choose another scenario
                  </button>
                </div>
              </div>
            ) : (
              <div className="shrink-0 border-t border-line bg-surface p-3 sm:p-4">
                {error && (
                  <p className="pb-2 text-sm text-[#B91C1C]" role="alert">
                    {error}
                  </p>
                )}
                <form onSubmit={send} className="flex items-center gap-2">
                  <input
                    className="input flex-1 !rounded-full"
                    value={input}
                    onChange={(event) => setInput(event.target.value)}
                    placeholder="Type your reply in English…"
                    aria-label="Your reply"
                    disabled={sending}
                    maxLength={1000}
                  />
                  <button
                    type="submit"
                    className="pill pill-primary !px-4"
                    disabled={!input.trim() || sending}
                  >
                    {sending ? "Sending…" : "Send"}
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <PageShell width="medium">
      <Link
        href="/learn"
        className="inline-flex items-center gap-1.5 rounded-full px-1 py-1 text-sm font-medium text-muted transition-colors hover:text-ink"
      >
        <ArrowLeftIcon className="h-4 w-4" />
        Learn
      </Link>

      <div className="canvas mt-3">
        <div className="max-w-xl">
          <p className="label">Speaking &amp; listening</p>
          <h1 className="display mt-2 text-[clamp(2.2rem,5vw,3.25rem)] text-ink">
            Conversation Practice
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">
            Pick a real-life situation and chat in English. The coach keeps the conversation going
            and gives feedback at the end.
          </p>
        </div>

        {listError && (
          <p
            className="mt-5 rounded-2xl border border-danger/25 bg-danger/5 px-4 py-3 text-sm text-[#B91C1C]"
            role="alert"
          >
            {listError}
          </p>
        )}

        {scenariosQuery.isLoading ? (
          <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-label="Loading scenarios">
            {[0, 1, 2, 3].map((item) => (
              <div key={item} className="h-52 animate-pulse rounded-2xl bg-surface-2" />
            ))}
          </div>
        ) : scenariosQuery.error ? (
          <div
            className="mt-7 rounded-2xl border border-danger/25 bg-danger/5 p-5 text-sm text-[#B91C1C]"
            role="alert"
          >
            <p>
              {scenariosQuery.error instanceof Error
                ? scenariosQuery.error.message
                : "Could not load scenarios."}
            </p>
            <button
              type="button"
              className="pill pill-outline mt-3 !py-1.5 text-xs !text-ink"
              onClick={() => scenariosQuery.refetch()}
            >
              Try again
            </button>
          </div>
        ) : (scenariosQuery.data ?? []).length === 0 ? (
          <p className="mt-7 rounded-2xl border border-dashed border-line bg-surface-2/70 px-6 py-10 text-center text-sm text-muted">
            No conversation scenarios are available right now.
          </p>
        ) : (
          <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {(scenariosQuery.data ?? []).map((scenario) => {
              const starting =
                startMutation.isPending && startMutation.variables === scenario.id;
              return (
                <div
                  key={scenario.id}
                  className="card flex flex-col transition-all duration-300 hover:-translate-y-1 hover:border-ink/15 hover:shadow-soft"
                >
                  <span className="grid h-10 w-10 place-items-center rounded-[14px] bg-accent-soft text-[#B93A0E]">
                    <MessageCircleIcon className="h-5 w-5" />
                  </span>
                  <h2 className="mt-4 font-serif text-xl font-medium tracking-tight text-ink">
                    {scenario.title}
                  </h2>
                  <p className="mt-1.5 flex-1 text-sm leading-relaxed text-muted">
                    {scenario.description}
                  </p>
                  <button
                    type="button"
                    className="pill pill-primary mt-5 w-full !py-2 text-xs"
                    disabled={startMutation.isPending}
                    onClick={() => startMutation.mutate(scenario.id)}
                    aria-label={`Start roleplay: ${scenario.title}`}
                  >
                    {starting ? "Starting…" : "Start roleplay"}
                    {!starting && <ArrowRightIcon className="h-3.5 w-3.5" />}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </PageShell>
  );
}
