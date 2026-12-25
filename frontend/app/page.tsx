"use client";

import { ComponentType, SVGProps, useEffect, useState } from "react";
import Link from "next/link";
import AnimatedContent from "@/components/reactbits/AnimatedContent";
import BlurText from "@/components/reactbits/BlurText";
import CountUp from "@/components/reactbits/CountUp";
import Marquee from "@/components/reactbits/Marquee";
import ScrollReveal from "@/components/reactbits/ScrollReveal";
import ShinyText from "@/components/reactbits/ShinyText";
import SpotlightCard from "@/components/reactbits/SpotlightCard";
import TiltedCard from "@/components/reactbits/TiltedCard";
import Logo from "@/components/Logo";
import {
  ArrowRightIcon,
  ArrowUpRightIcon,
  BookOpenIcon,
  CheckIcon,
  LayersIcon,
  MenuIcon,
  MessageCircleIcon,
  PlayIcon,
  XIcon,
} from "@/components/Icons";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { href: "/library", label: "Library" },
  { href: "/vocabulary", label: "Vocabulary" },
  { href: "/learn", label: "Learn" },
  { href: "/#about", label: "About" },
];

const MARQUEE_ITEMS = [
  "TXT",
  "PDF",
  "English → हिंदी",
  "हिंदी → English",
  "Flashcards",
  "Speaking",
  "Writing",
  "Quiz",
  "Conversation",
];

interface Feature {
  href: string;
  title: string;
  description: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  count: number;
  suffix: string;
  metaLabel: string;
  cta: string;
}

const FEATURES: Feature[] = [
  {
    href: "/library",
    title: "Reader + Sidebar",
    description:
      "Select any word or sentence while reading and the meaning appears beside the page — English to Hindi or Hindi to English.",
    icon: BookOpenIcon,
    count: 1,
    suffix: " tap",
    metaLabel: "to translate a word",
    cta: "Open library",
  },
  {
    href: "/learn",
    title: "Daily Practice",
    description:
      "A word, a sentence and a prompt each day. Build a streak with speaking, writing, flashcards, quiz and conversation.",
    icon: LayersIcon,
    count: 3,
    suffix: "",
    metaLabel: "tasks every day",
    cta: "Start practising",
  },
  {
    href: "/learn/conversation",
    title: "Communication",
    description:
      "Speak sentences aloud, get gentle writing corrections and roleplay real-life situations with a patient coach.",
    icon: MessageCircleIcon,
    count: 100,
    suffix: "%",
    metaLabel: "personal and free",
    cta: "Try conversation",
  },
];

const STEPS = [
  {
    title: "Upload a book",
    body: "Drop in a .txt or .pdf in English or Hindi. It is split into clean pages automatically.",
  },
  {
    title: "Select any word",
    body: "Highlight a word or sentence. The sidebar translates it instantly and shows an example.",
  },
  {
    title: "Save & practise",
    body: "Save words to vocabulary, then review them with flashcards, speaking, writing and quizzes.",
  },
];

const AVATARS = [
  { letter: "A", className: "bg-ink text-white" },
  { letter: "अ", className: "bg-accent-soft font-hindi text-accent" },
  { letter: "S", className: "bg-line text-ink" },
];

export default function HomePage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [stepsOpen, setStepsOpen] = useState(false);

  useEffect(() => {
    if (!stepsOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setStepsOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [stepsOpen]);

  return (
    <div className="min-h-[100dvh] bg-bg">
      <div className="mx-auto max-w-[1200px] px-4 pt-4 sm:pt-6">
        {/* Hero canvas card */}
        <div className="canvas relative overflow-hidden !p-0">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-28 h-80 w-80 rounded-full bg-accent-soft blur-3xl"
          />

          <div className="relative px-5 pb-8 pt-4 sm:px-8 sm:pb-10 sm:pt-6 lg:pb-14">
            {/* Navbar */}
            <nav className="flex items-center justify-between gap-3" aria-label="Main">
              <Logo href="/" />

              <div className="hidden items-center gap-1 lg:flex">
                {NAV_LINKS.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="rounded-full px-3.5 py-2 text-sm text-muted transition-colors hover:bg-surface-2 hover:text-ink"
                  >
                    {link.label}
                  </Link>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <Link href="/library" className="pill pill-primary hidden sm:inline-flex">
                  Start Reading — It&apos;s Free
                </Link>
                <button
                  type="button"
                  className="pill pill-outline !px-2.5 lg:hidden"
                  aria-label={menuOpen ? "Close menu" : "Open menu"}
                  aria-expanded={menuOpen}
                  onClick={() => setMenuOpen((value) => !value)}
                >
                  {menuOpen ? <XIcon className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
                </button>
              </div>
            </nav>

            {menuOpen && (
              <div className="mt-3 animate-fade-in rounded-2xl border border-line bg-surface p-2 shadow-soft lg:hidden">
                {NAV_LINKS.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center justify-between rounded-xl px-4 py-3 text-sm text-muted transition-colors hover:bg-surface-2 hover:text-ink"
                  >
                    {link.label}
                  </Link>
                ))}
                <Link
                  href="/library"
                  onClick={() => setMenuOpen(false)}
                  className="pill pill-primary mt-2 w-full"
                >
                  Start Reading — It&apos;s Free
                </Link>
              </div>
            )}

            {/* Hero */}
            <div className="grid items-center gap-12 pt-10 sm:pt-12 lg:grid-cols-[1.1fr_0.9fr] lg:gap-8 lg:pt-16">
              <AnimatedContent
                className="min-w-0"
                distance={22}
                duration={0.6}
                threshold={0.05}
              >
                <div className="inline-flex w-fit items-center gap-2 rounded-full border border-line bg-surface-2 px-3.5 py-1.5 text-xs font-medium text-ink">
                  <BookOpenIcon className="h-3.5 w-3.5 text-accent" />
                  Read English &amp; Hindi books
                </div>

                <h1 className="display mt-6 text-[clamp(2.85rem,8.4vw,5.4rem)] text-ink">
                  <span className="block">
                    <BlurText text="Read. Tap." delay={90} stepDuration={0.3} />
                  </span>
                  <span className="flex flex-wrap items-baseline">
                    <BlurText text="Understand" delay={110} stepDuration={0.3} />
                    <span className="display text-accent">.</span>
                  </span>
                </h1>

                <p className="mt-6 max-w-md text-base leading-relaxed text-muted">
                  Upload a book in English or Hindi. Select any word or sentence — the sidebar
                  shows the meaning instantly. Save words, practise speaking and writing, and
                  actually learn English.
                </p>

                <div className="my-7 h-px w-full max-w-md bg-line" />

                <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                  <div className="flex items-center gap-3">
                    <div className="flex -space-x-2" aria-hidden="true">
                      {AVATARS.map((avatar) => (
                        <span
                          key={avatar.letter}
                          className={cn(
                            "grid h-8 w-8 place-items-center rounded-full border-2 border-surface text-[11px] font-semibold",
                            avatar.className
                          )}
                        >
                          {avatar.letter}
                        </span>
                      ))}
                    </div>
                    <div className="leading-tight">
                      <p className="text-xs font-medium text-ink">
                        Loved by learners · 100% free
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted">
                        Private, personal, no account needed
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-sm font-medium text-ink">
                    <span className="text-accent" aria-hidden="true">
                      ★
                    </span>
                    4.9
                  </span>
                </div>

                <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-4">
                  <Link href="/library" className="pill pill-primary !px-6 !py-3 text-[15px]">
                    Open Library — It&apos;s Free
                    <ArrowRightIcon className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/learn"
                    className="group inline-flex items-center gap-1 border-b border-transparent pb-0.5 text-sm font-medium text-ink transition-colors hover:border-ink"
                  >
                    Try Daily Practice
                    <ArrowUpRightIcon className="h-4 w-4 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </Link>
                </div>
              </AnimatedContent>

              {/* Right visual */}
              <AnimatedContent
                className="min-w-0"
                direction="horizontal"
                reverse
                distance={26}
                delay={0.12}
                duration={0.65}
                threshold={0.05}
              >
                <div className="relative mx-auto w-full max-w-[440px]">
                  <div className="relative mx-auto aspect-[3/4] w-[78%] max-h-[460px]">
                    <SpotlightCard
                      spotlightColor="rgba(255, 255, 255, 0.4)"
                      className="h-full w-full rounded-[24px] bg-accent shadow-soft"
                    >
                      <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden px-5 pb-12 pt-10 text-white">
                        <div
                          aria-hidden="true"
                          className="absolute -left-16 -top-16 h-52 w-52 rounded-full border border-white/20"
                        />
                        <div
                          aria-hidden="true"
                          className="absolute -bottom-24 -right-16 h-64 w-64 rounded-full bg-white/10"
                        />

                        <div className="absolute inset-x-5 top-5 flex items-center justify-between text-[10px] font-medium uppercase tracking-[0.2em] text-white/75">
                          <span>English Sathi</span>
                          <span className="font-hindi tracking-normal">अ → A</span>
                        </div>

                        <div className="relative flex items-center justify-center">
                          <span
                            aria-hidden="true"
                            className="font-hindi text-[clamp(5.5rem,13vw,9rem)] font-semibold leading-none text-white/95"
                          >
                            अ
                          </span>
                          <span
                            aria-hidden="true"
                            className="ml-3 font-serif text-[clamp(4rem,10vw,6.75rem)] italic leading-none text-ink/80"
                          >
                            A
                          </span>
                        </div>

                        <div className="mt-5 flex flex-col items-center gap-2">
                          <span className="h-px w-16 bg-white/40" />
                          <p className="text-center text-[11px] font-medium uppercase tracking-[0.18em] text-white/85">
                            Tap a word · get the meaning
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => setStepsOpen(true)}
                          aria-label="See how English Sathi works in three steps"
                          className="absolute bottom-5 left-1/2 z-20 grid h-12 w-12 -translate-x-1/2 place-items-center rounded-full border border-white/50 bg-white/25 text-white backdrop-blur-md transition duration-200 hover:scale-105 hover:bg-white/35"
                        >
                          <PlayIcon className="ml-0.5 h-5 w-5" />
                        </button>
                      </div>
                    </SpotlightCard>
                  </div>

                  {/* Floating chips & cards */}
                  <div className="pointer-events-none absolute left-0 top-[12%] z-20 flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-[11px] font-medium text-ink shadow-soft sm:text-xs">
                    <CheckIcon className="h-3.5 w-3.5 text-accent" />
                    Select any word
                  </div>
                  <div className="pointer-events-none absolute left-0 top-[48%] z-20 hidden items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink shadow-soft sm:flex">
                    <CheckIcon className="h-3.5 w-3.5 text-accent" />
                    Instant Hindi meaning
                  </div>

                  <TiltedCard className="absolute right-0 top-[4%] z-20 w-[122px] sm:w-[140px]">
                    <div className="rounded-[18px] border border-white/50 bg-white/85 p-3.5 shadow-soft backdrop-blur-md">
                      <p className="label !text-[9px]">Up to</p>
                      <p className="display mt-1 text-[28px] text-ink">
                        60<span className="text-accent">%</span>
                      </p>
                      <p className="mt-0.5 text-[10px] font-medium text-muted">faster reading</p>
                    </div>
                  </TiltedCard>

                  <TiltedCard
                    className="absolute bottom-[4%] right-0 z-20 w-[140px] sm:w-[158px]"
                    rotateAmplitude={12}
                  >
                    <div className="rounded-[18px] border border-line bg-surface p-3.5 shadow-lift">
                      <p className="label !text-[9px]">Saved words</p>
                      <p className="display mt-1 text-[26px] text-ink">1,240</p>
                      <p className="mt-1 flex items-center gap-1 text-[11px] font-medium text-ink">
                        <span className="text-accent" aria-hidden="true">
                          ★
                        </span>
                        4.9
                        <span className="font-normal text-muted">· in your deck</span>
                      </p>
                    </div>
                  </TiltedCard>
                </div>
              </AnimatedContent>
            </div>
          </div>
        </div>
      </div>

      {/* Logo / feature strip */}
      <section className="mx-auto mt-10 max-w-[1200px] px-4 md:mt-12" aria-label="Supported formats and skills">
        <p className="label text-center">
          <ShinyText text="Works with your books and your daily practice" speed={6} />
        </p>
        <div className="mt-5">
          <Marquee speed={32} gap={10}>
            {MARQUEE_ITEMS.map((item) => (
              <span
                key={item}
                className="mx-1 inline-flex items-center whitespace-nowrap rounded-full border border-line bg-surface px-4 py-2 text-sm font-medium text-muted"
              >
                {item}
              </span>
            ))}
          </Marquee>
        </div>
      </section>

      {/* Feature cards */}
      <section id="about" className="mx-auto mt-16 max-w-[1200px] scroll-mt-6 px-4 md:mt-24">
        <ScrollReveal className="mx-auto max-w-2xl text-center">
          <p className="label">Everything in one quiet place</p>
          <h2 className="display mt-3 text-[clamp(2rem,4.6vw,3.3rem)] text-ink">
            Read more. Look less up.
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-muted sm:text-base">
            English Sathi keeps the book, the dictionary and the practice in one calm workspace —
            built for one learner, you.
          </p>
        </ScrollReveal>

        <div className="mt-10 grid gap-4 md:grid-cols-3 md:gap-5">
          {FEATURES.map((feature, index) => {
            const FeatureIcon = feature.icon;
            return (
              <ScrollReveal key={feature.href} delay={index * 0.08} className="h-full">
                <Link
                  href={feature.href}
                  className="card group flex h-full flex-col p-6 transition-all duration-300 hover:-translate-y-1 hover:border-ink/15 hover:shadow-soft"
                >
                  <div className="flex items-center justify-between">
                    <span className="grid h-10 w-10 place-items-center rounded-[14px] bg-accent-soft text-accent">
                      <FeatureIcon className="h-5 w-5" />
                    </span>
                    <span className="label">{String(index + 1).padStart(2, "0")}</span>
                  </div>

                  <h3 className="display mt-6 text-2xl text-ink">{feature.title}</h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">
                    {feature.description}
                  </p>

                  <div className="mt-6 flex items-end justify-between gap-3 border-t border-line pt-4">
                    <div>
                      <p className="display text-3xl text-ink">
                        <CountUp to={feature.count} duration={1.4} delay={0.1} />
                        {feature.suffix}
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted">{feature.metaLabel}</p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-sm font-medium text-ink transition-colors group-hover:text-accent">
                      {feature.cta}
                      <ArrowUpRightIcon className="h-4 w-4 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                    </span>
                  </div>
                </Link>
              </ScrollReveal>
            );
          })}
        </div>
      </section>

      {/* Footer */}
      <footer className="mx-auto mt-16 max-w-[1200px] px-4 pb-10 md:mt-20">
        <div className="flex flex-col items-start justify-between gap-4 border-t border-line pt-6 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <Logo href="/" />
            <span className="hidden h-4 w-px bg-line sm:block" />
            <p className="text-xs text-muted">Built for personal learning.</p>
          </div>
          <nav
            className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted"
            aria-label="Footer"
          >
            <Link href="/library" className="transition-colors hover:text-ink">
              Library
            </Link>
            <Link href="/vocabulary" className="transition-colors hover:text-ink">
              Vocabulary
            </Link>
            <Link href="/learn" className="transition-colors hover:text-ink">
              Learn
            </Link>
            <span className="text-muted/70">Docs live in the project README</span>
          </nav>
        </div>
      </footer>

      {/* How it works modal */}
      {stepsOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 p-4 backdrop-blur-sm sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="how-it-works-title"
          onClick={() => setStepsOpen(false)}
        >
          <div
            className="canvas w-full max-w-md animate-pop-in !p-6 shadow-lift"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="label">How it works</p>
                <h2 id="how-it-works-title" className="display mt-1 text-3xl text-ink">
                  Three calm steps.
                </h2>
              </div>
              <button
                type="button"
                autoFocus
                className="pill pill-outline !p-2"
                onClick={() => setStepsOpen(false)}
                aria-label="Close"
              >
                <XIcon className="h-4 w-4" />
              </button>
            </div>

            <ol className="mt-5 space-y-4">
              {STEPS.map((step, index) => (
                <li key={step.title} className="flex gap-3">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-accent-soft text-xs font-semibold text-accent">
                    {index + 1}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-ink">{step.title}</p>
                    <p className="mt-0.5 text-sm leading-relaxed text-muted">{step.body}</p>
                  </div>
                </li>
              ))}
            </ol>

            <Link
              href="/library"
              onClick={() => setStepsOpen(false)}
              className="pill pill-primary mt-6 w-full"
            >
              Open Library — It&apos;s Free
              <ArrowRightIcon className="h-4 w-4" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
