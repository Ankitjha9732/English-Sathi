"use client";

import { useEffect } from "react";
import Link from "next/link";
import {
  BookOpen,
  Bookmark,
  ChevronLeft,
  Maximize2,
  Minimize2,
  Minus,
  MoreHorizontal,
  MoveHorizontal,
  PanelRightClose,
  PanelRightOpen,
  Plus,
  Scan,
} from "lucide-react";
import type { PdfZoomMode, ReadingMode } from "@/lib/reader";
import { cn } from "@/lib/utils";

interface ReaderTopBarProps {
  title: string;
  subtitle: string;
  coverUrl?: string | null;
  isPdfBook: boolean;
  mode: ReadingMode;
  onModeChange: (mode: ReadingMode) => void;
  showPdfZoom: boolean;
  zoomMode: PdfZoomMode;
  zoomPercent: number;
  zoomInDisabled: boolean;
  zoomOutDisabled: boolean;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetZoom: () => void;
  onFitWidth: () => void;
  onFitPage: () => void;
  fontSize: number;
  fontIncreaseDisabled: boolean;
  fontDecreaseDisabled: boolean;
  onFontIncrease: () => void;
  onFontDecrease: () => void;
  onFontReset: () => void;
  tocOpen: boolean;
  onToggleToc: () => void;
  translatorOpen: boolean;
  onToggleTranslator: () => void;
  settingsOpen: boolean;
  onToggleSettings: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  bookmarked: boolean;
  onToggleBookmark: () => void;
  overflowOpen: boolean;
  onOverflowOpenChange: (open: boolean) => void;
  onOpenSettingsFromMenu: () => void;
}

const SMALL_TITLE_WORDS = new Set([
  "a",
  "an",
  "and",
  "as",
  "at",
  "but",
  "by",
  "for",
  "from",
  "in",
  "nor",
  "of",
  "on",
  "or",
  "the",
  "to",
  "with",
]);

export function titleForDisplay(title: string): string {
  const hadSeparators = /[_-]/.test(title);
  const cleaned = title.replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
  if (!cleaned) return "Untitled";
  const looksLikeSlug = hadSeparators || cleaned === cleaned.toLowerCase();
  if (!looksLikeSlug) return cleaned;
  const words = cleaned.split(" ");
  return words
    .map((word, index) => {
      const lower = word.toLowerCase();
      if (index > 0 && index < words.length - 1 && SMALL_TITLE_WORDS.has(lower)) {
        return lower;
      }
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(" ");
}

function bookInitials(title: string): string {
  const cleaned = title.replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
  const words = cleaned.split(" ").filter(Boolean);
  const skip = new Set(["the", "a", "an"]);
  const significant = words.filter((word) => !skip.has(word.toLowerCase()));
  const source = significant.length > 0 ? significant : words;
  const letters = source
    .slice(0, 2)
    .map((word) => Array.from(word)[0] ?? "")
    .join("");
  return (letters || "ES").toUpperCase();
}

function IconButton({
  label,
  onClick,
  children,
  active = false,
  pressed,
  expanded,
  hasPopup,
  className,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
  active?: boolean;
  pressed?: boolean;
  expanded?: boolean;
  hasPopup?: "dialog" | "menu" | boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      aria-expanded={expanded}
      aria-haspopup={hasPopup}
      className={cn(
        "h-10 w-10 shrink-0 place-items-center rounded-xl border border-white/[0.08] bg-reader-panel text-reader-text transition-colors hover:bg-reader-panel-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-reader-accent",
        active && "border-reader-accent/50 bg-reader-accent/15 text-reader-accent",
        className
      )}
    >
      {children}
    </button>
  );
}

function StepperButton({
  label,
  onClick,
  disabled,
  children,
  className,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={cn(
        "grid h-9 w-9 place-items-center rounded-lg text-reader-muted transition-colors hover:bg-reader-panel-2 hover:text-reader-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-reader-accent disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:text-reader-muted",
        className
      )}
    >
      {children}
    </button>
  );
}

export default function ReaderTopBar({
  title,
  subtitle,
  coverUrl,
  isPdfBook,
  mode,
  onModeChange,
  showPdfZoom,
  zoomMode,
  zoomPercent,
  zoomInDisabled,
  zoomOutDisabled,
  onZoomIn,
  onZoomOut,
  onResetZoom,
  onFitWidth,
  onFitPage,
  fontSize,
  fontIncreaseDisabled,
  fontDecreaseDisabled,
  onFontIncrease,
  onFontDecrease,
  onFontReset,
  tocOpen,
  onToggleToc,
  translatorOpen,
  onToggleTranslator,
  settingsOpen,
  onToggleSettings,
  isFullscreen,
  onToggleFullscreen,
  bookmarked,
  onToggleBookmark,
  overflowOpen,
  onOverflowOpenChange,
  onOpenSettingsFromMenu,
}: ReaderTopBarProps) {
  useEffect(() => {
    const media = window.matchMedia("(min-width: 1024px)");
    const onChange = () => {
      if (media.matches) onOverflowOpenChange(false);
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [onOverflowOpenChange]);

  const initials = bookInitials(title);

  return (
    <>
      <header className="relative z-30 flex h-[68px] shrink-0 items-center gap-2 border-b border-white/[0.08] bg-reader-bg px-3 md:gap-3 md:px-4">
        <div className="flex min-w-0 flex-1 items-center gap-2 md:gap-3">
          <Link
            href="/library"
            aria-label="Back to library"
            title="Back to library"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-white/[0.08] bg-reader-panel text-reader-text transition-colors hover:bg-reader-panel-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-reader-accent"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </Link>

          {coverUrl ? (
            <img
              src={coverUrl}
              alt=""
              className="h-12 w-9 shrink-0 rounded-md object-cover shadow-sm ring-1 ring-white/10"
            />
          ) : (
            <div
              aria-hidden="true"
              className="relative flex h-12 w-9 shrink-0 items-end justify-center overflow-hidden rounded-md bg-gradient-to-br from-reader-accent via-[#B8431F] to-[#7A2A12] shadow-sm ring-1 ring-white/10"
            >
              <span className="absolute -right-2 -top-3 h-7 w-7 rounded-full border border-white/25" />
              <span className="pb-1.5 font-reader-serif text-[11px] font-semibold leading-none tracking-wide text-white/95">
                {initials}
              </span>
            </div>
          )}

          <div className="min-w-0 flex-1">
            <h1 className="truncate text-[15px] font-semibold leading-tight tracking-[-0.01em] text-reader-text">
              {title}
            </h1>
            <p className="mt-0.5 truncate text-[12px] leading-tight text-reader-muted" title={subtitle}>
              {subtitle}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {isPdfBook ? (
            <div
              role="group"
              aria-label="Reading mode"
              className="hidden h-11 items-center rounded-xl border border-white/[0.08] bg-reader-panel p-1 lg:flex"
            >
              {(["read", "original"] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => onModeChange(value)}
                  aria-pressed={mode === value}
                  title={value === "read" ? "Reflowed reader text" : "Original PDF pages"}
                  className={cn(
                    "h-9 rounded-lg px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-reader-accent",
                    mode === value
                      ? "bg-reader-accent text-white shadow-sm"
                      : "text-reader-muted hover:bg-reader-panel-2 hover:text-reader-text"
                  )}
                >
                  {value === "read" ? "Reader text" : "PDF pages"}
                </button>
              ))}
            </div>
          ) : null}

          <div
            role="group"
            aria-label={showPdfZoom ? "PDF zoom" : "Font size"}
            className="hidden h-11 items-center rounded-xl border border-white/[0.08] bg-reader-panel p-1 lg:flex"
          >
            {showPdfZoom ? (
              <>
                <StepperButton
                  label="Zoom out"
                  onClick={onZoomOut}
                  disabled={zoomOutDisabled}
                >
                  <Minus className="h-4 w-4" aria-hidden="true" />
                </StepperButton>
                <button
                  type="button"
                  onClick={onResetZoom}
                  aria-label={`Zoom ${zoomPercent}% — reset to fit width`}
                  title="Reset zoom to fit width"
                  className="h-9 min-w-[52px] rounded-lg px-2 text-center text-[11px] font-semibold tabular-nums text-reader-text transition-colors hover:bg-reader-panel-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-reader-accent"
                >
                  {zoomPercent}%
                </button>
                <StepperButton
                  label="Zoom in"
                  onClick={onZoomIn}
                  disabled={zoomInDisabled}
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                </StepperButton>
                <span className="mx-1 h-5 w-px bg-white/10" aria-hidden="true" />
                <button
                  type="button"
                  onClick={onFitWidth}
                  aria-pressed={zoomMode === "fit-width"}
                  title="Fit width"
                  className={cn(
                    "inline-flex h-9 items-center gap-1.5 rounded-lg px-2 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-reader-accent",
                    zoomMode === "fit-width"
                      ? "bg-reader-accent text-white"
                      : "text-reader-muted hover:bg-reader-panel-2 hover:text-reader-text"
                  )}
                >
                  <MoveHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden xl:inline">Fit width</span>
                </button>
                <button
                  type="button"
                  onClick={onFitPage}
                  aria-pressed={zoomMode === "fit-page"}
                  title="Fit page"
                  className={cn(
                    "inline-flex h-9 items-center gap-1.5 rounded-lg px-2 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-reader-accent",
                    zoomMode === "fit-page"
                      ? "bg-reader-accent text-white"
                      : "text-reader-muted hover:bg-reader-panel-2 hover:text-reader-text"
                  )}
                >
                  <Scan className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden xl:inline">Fit page</span>
                </button>
              </>
            ) : (
              <>
                <StepperButton
                  label="Decrease font size"
                  onClick={onFontDecrease}
                  disabled={fontDecreaseDisabled}
                >
                  <Minus className="h-4 w-4" aria-hidden="true" />
                </StepperButton>
                <button
                  type="button"
                  onClick={onFontReset}
                  aria-label={`Font size ${fontSize}px — reset to default`}
                  title="Reset font size"
                  className="h-9 min-w-[48px] rounded-lg px-2 text-center text-[11px] font-semibold tabular-nums text-reader-text transition-colors hover:bg-reader-panel-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-reader-accent"
                >
                  {fontSize}px
                </button>
                <StepperButton
                  label="Increase font size"
                  onClick={onFontIncrease}
                  disabled={fontIncreaseDisabled}
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                </StepperButton>
              </>
            )}
          </div>

          <IconButton
            label={tocOpen ? "Hide contents" : "Show contents"}
            onClick={onToggleToc}
            pressed={tocOpen}
            active={tocOpen}
            className="grid"
          >
            <BookOpen className="h-[18px] w-[18px]" aria-hidden="true" />
          </IconButton>

          <IconButton
            label={translatorOpen ? "Hide translator" : "Show translator"}
            onClick={onToggleTranslator}
            pressed={translatorOpen}
            active={translatorOpen}
            className="grid"
          >
            {translatorOpen ? (
              <PanelRightClose className="h-[18px] w-[18px]" aria-hidden="true" />
            ) : (
              <PanelRightOpen className="h-[18px] w-[18px]" aria-hidden="true" />
            )}
          </IconButton>

          <IconButton
            label="Reading settings"
            onClick={onToggleSettings}
            active={settingsOpen}
            expanded={settingsOpen}
            hasPopup="dialog"
            className="hidden md:grid"
          >
            <span className="font-reader-serif text-[15px] font-semibold leading-none">Aa</span>
          </IconButton>

          <IconButton
            label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
            onClick={onToggleFullscreen}
            pressed={isFullscreen}
            className="hidden md:grid"
          >
            {isFullscreen ? (
              <Minimize2 className="h-[18px] w-[18px]" aria-hidden="true" />
            ) : (
              <Maximize2 className="h-[18px] w-[18px]" aria-hidden="true" />
            )}
          </IconButton>

          <IconButton
            label={bookmarked ? "Remove bookmark from this page" : "Bookmark this page"}
            onClick={onToggleBookmark}
            pressed={bookmarked}
            active={bookmarked}
            className="hidden xl:grid"
          >
            <Bookmark
              className="h-[18px] w-[18px]"
              fill={bookmarked ? "currentColor" : "none"}
              aria-hidden="true"
            />
          </IconButton>

          <IconButton
            label="More reader controls"
            onClick={() => onOverflowOpenChange(!overflowOpen)}
            expanded={overflowOpen}
            hasPopup="dialog"
            active={overflowOpen}
            className="grid lg:hidden"
          >
            <MoreHorizontal className="h-5 w-5" aria-hidden="true" />
          </IconButton>
        </div>
      </header>

      {overflowOpen ? (
        <>
          <button
            type="button"
            tabIndex={-1}
            aria-hidden="true"
            onClick={() => onOverflowOpenChange(false)}
            className="fixed inset-0 z-40 cursor-default bg-black/55 backdrop-blur-[2px] lg:hidden"
          />
          <div
            role="dialog"
            aria-label="Reader controls"
            className="reader-scroll fixed right-3 top-[76px] z-50 max-h-[calc(100dvh-92px)] w-[min(330px,calc(100vw-1.5rem))] animate-pop-in overflow-y-auto rounded-2xl border border-white/[0.08] bg-reader-panel p-3 text-reader-text shadow-reader-card lg:hidden"
          >
            {isPdfBook ? (
              <div>
                <p className="px-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-reader-muted">
                  Mode
                </p>
                <div className="mt-2 grid grid-cols-2 gap-1 rounded-xl border border-white/[0.08] bg-reader-panel-2 p-1">
                  {(["read", "original"] as const).map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => onModeChange(value)}
                      aria-pressed={mode === value}
                      className={cn(
                        "h-11 rounded-lg px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-reader-accent",
                        mode === value
                          ? "bg-reader-accent text-white shadow-sm"
                          : "text-reader-muted hover:text-reader-text"
                      )}
                    >
                      {value === "read" ? "Reader text" : "PDF pages"}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            <div className={cn(isPdfBook && "mt-4")}>
              <p className="px-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-reader-muted">
                {showPdfZoom ? "PDF zoom" : "Font size"}
              </p>
              {showPdfZoom ? (
                <div className="mt-2 space-y-2">
                  <div className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-reader-panel-2 p-1">
                    <button
                      type="button"
                      onClick={onZoomOut}
                      disabled={zoomOutDisabled}
                      aria-label="Zoom out"
                      title="Zoom out"
                      className="grid h-11 w-11 place-items-center rounded-lg text-reader-text transition-colors hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-reader-accent disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      <Minus className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={onResetZoom}
                      aria-label={`Zoom ${zoomPercent}% — reset to fit width`}
                      className="h-11 min-w-[72px] rounded-lg px-2 text-center text-sm font-semibold tabular-nums text-reader-text transition-colors hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-reader-accent"
                    >
                      {zoomPercent}%
                    </button>
                    <button
                      type="button"
                      onClick={onZoomIn}
                      disabled={zoomInDisabled}
                      aria-label="Zoom in"
                      title="Zoom in"
                      className="grid h-11 w-11 place-items-center rounded-lg text-reader-text transition-colors hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-reader-accent disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={onFitWidth}
                      aria-pressed={zoomMode === "fit-width"}
                      className={cn(
                        "inline-flex h-11 items-center justify-center gap-2 rounded-xl border px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-reader-accent",
                        zoomMode === "fit-width"
                          ? "border-reader-accent bg-reader-accent text-white"
                          : "border-white/[0.08] bg-reader-panel-2 text-reader-text hover:bg-reader-panel"
                      )}
                    >
                      <MoveHorizontal className="h-4 w-4" aria-hidden="true" />
                      Fit width
                    </button>
                    <button
                      type="button"
                      onClick={onFitPage}
                      aria-pressed={zoomMode === "fit-page"}
                      className={cn(
                        "inline-flex h-11 items-center justify-center gap-2 rounded-xl border px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-reader-accent",
                        zoomMode === "fit-page"
                          ? "border-reader-accent bg-reader-accent text-white"
                          : "border-white/[0.08] bg-reader-panel-2 text-reader-text hover:bg-reader-panel"
                      )}
                    >
                      <Scan className="h-4 w-4" aria-hidden="true" />
                      Fit page
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-2 flex items-center justify-between rounded-xl border border-white/[0.08] bg-reader-panel-2 p-1">
                  <button
                    type="button"
                    onClick={onFontDecrease}
                    disabled={fontDecreaseDisabled}
                    aria-label="Decrease font size"
                    title="Decrease font size"
                    className="grid h-11 w-11 place-items-center rounded-lg text-reader-text transition-colors hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-reader-accent disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    <Minus className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={onFontReset}
                    aria-label={`Font size ${fontSize}px — reset to default`}
                    className="h-11 min-w-[72px] rounded-lg px-2 text-center text-sm font-semibold tabular-nums text-reader-text transition-colors hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-reader-accent"
                  >
                    {fontSize}px
                  </button>
                  <button
                    type="button"
                    onClick={onFontIncrease}
                    disabled={fontIncreaseDisabled}
                    aria-label="Increase font size"
                    title="Increase font size"
                    className="grid h-11 w-11 place-items-center rounded-lg text-reader-text transition-colors hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-reader-accent disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>

            <div className="my-3 h-px bg-white/[0.08]" />

            <div className="space-y-1">
              <button
                type="button"
                onClick={() => {
                  onOverflowOpenChange(false);
                  onOpenSettingsFromMenu();
                }}
                className="flex min-h-[48px] w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-medium text-reader-text transition-colors hover:bg-reader-panel-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-reader-accent"
              >
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-white/[0.08] bg-reader-panel-2 font-reader-serif text-[13px] font-semibold">
                  Aa
                </span>
                Reading settings
                <span className="ml-auto text-[11px] font-normal text-reader-muted">
                  Theme · Type
                </span>
              </button>
              <button
                type="button"
                onClick={onToggleFullscreen}
                className="flex min-h-[48px] w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-medium text-reader-text transition-colors hover:bg-reader-panel-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-reader-accent"
              >
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-white/[0.08] bg-reader-panel-2 text-reader-muted">
                  {isFullscreen ? (
                    <Minimize2 className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Maximize2 className="h-4 w-4" aria-hidden="true" />
                  )}
                </span>
                {isFullscreen ? "Exit fullscreen" : "Fullscreen"}
                <span className="ml-auto text-[11px] font-normal text-reader-muted">F</span>
              </button>
              <button
                type="button"
                onClick={onToggleBookmark}
                className="flex min-h-[48px] w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-medium text-reader-text transition-colors hover:bg-reader-panel-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-reader-accent"
              >
                <span
                  className={cn(
                    "grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-white/[0.08] bg-reader-panel-2",
                    bookmarked ? "text-reader-accent" : "text-reader-muted"
                  )}
                >
                  <Bookmark
                    className="h-4 w-4"
                    fill={bookmarked ? "currentColor" : "none"}
                    aria-hidden="true"
                  />
                </span>
                {bookmarked ? "Remove bookmark" : "Bookmark this page"}
              </button>
            </div>
          </div>
        </>
      ) : null}
    </>
  );
}
