"use client";

import { Minus, Plus, RefreshCw, X } from "lucide-react";
import {
  LINE_HEIGHT_STEP,
  MAX_FONT_SIZE,
  MAX_LINE_HEIGHT,
  MIN_FONT_SIZE,
  MIN_LINE_HEIGHT,
  READER_FONT_FAMILIES,
  READER_THEMES,
  clamp,
  roundLineHeight,
} from "@/lib/reader";
import type { ReaderFontFamily, ReaderTheme } from "@/lib/reader";
import { cn } from "@/lib/utils";

interface ReadingSettingsPanelProps {
  theme: ReaderTheme;
  onThemeChange: (theme: ReaderTheme) => void;
  fontFamily: ReaderFontFamily;
  onFontFamilyChange: (family: ReaderFontFamily) => void;
  fontSize: number;
  onFontSizeChange: (size: number) => void;
  lineHeight: number;
  onLineHeightChange: (lineHeight: number) => void;
  isPdfBook: boolean;
  reextractPending: boolean;
  reextractSuccess: boolean;
  reextractError: string | null;
  onReextract: () => void;
  onClose: () => void;
}

function StepButton({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className="grid h-10 w-10 place-items-center rounded-xl border border-white/[0.08] bg-reader-panel-2 text-reader-text transition-colors hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-reader-accent disabled:cursor-not-allowed disabled:opacity-35"
    >
      {children}
    </button>
  );
}

export default function ReadingSettingsPanel({
  theme,
  onThemeChange,
  fontFamily,
  onFontFamilyChange,
  fontSize,
  onFontSizeChange,
  lineHeight,
  onLineHeightChange,
  isPdfBook,
  reextractPending,
  reextractSuccess,
  reextractError,
  onReextract,
  onClose,
}: ReadingSettingsPanelProps) {
  const fontPercent = Math.max(
    0,
    Math.min(100, ((fontSize - MIN_FONT_SIZE) / (MAX_FONT_SIZE - MIN_FONT_SIZE)) * 100)
  );
  const linePercent = Math.max(
    0,
    Math.min(100, ((lineHeight - MIN_LINE_HEIGHT) / (MAX_LINE_HEIGHT - MIN_LINE_HEIGHT)) * 100)
  );

  return (
    <>
      <button
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 z-40 cursor-default bg-black/55 backdrop-blur-[2px]"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Reading settings"
        className="reader-scroll fixed right-3 top-[76px] z-50 max-h-[calc(100dvh-92px)] w-[min(360px,calc(100vw-1.5rem))] animate-pop-in overflow-y-auto rounded-[22px] border border-white/[0.08] bg-reader-panel p-5 text-reader-text shadow-reader-card"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-reader-accent">
              Reading
            </p>
            <p className="mt-1 font-reader-serif text-xl leading-tight text-reader-text">
              Reading settings
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close reading settings"
            title="Close reading settings"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-white/[0.08] bg-reader-panel text-reader-muted transition-colors hover:bg-reader-panel-2 hover:text-reader-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-reader-accent"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 space-y-5">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-reader-muted">
              Book canvas theme
            </p>
            <div className="mt-2 grid grid-cols-3 gap-2" role="group" aria-label="Book canvas theme">
              {READER_THEMES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onThemeChange(item.id)}
                  aria-pressed={theme === item.id}
                  className={cn(
                    "flex min-h-[52px] flex-col items-center justify-center gap-1.5 rounded-xl border px-2 py-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-reader-accent",
                    theme === item.id
                      ? "border-reader-accent bg-reader-accent/10 text-reader-text"
                      : "border-white/[0.08] bg-reader-panel-2 text-reader-muted hover:text-reader-text"
                  )}
                >
                  <span
                    className="h-5 w-5 rounded-full border border-white/20 shadow-sm"
                    style={{ backgroundColor: item.swatch }}
                    aria-hidden="true"
                  />
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-reader-muted">
                  Font size
                </p>
                <p className="mt-0.5 text-xs tabular-nums text-reader-muted">{fontSize}px</p>
              </div>
              <div
                className="flex items-center gap-1"
                role="group"
                aria-label="Font size"
              >
                <StepButton
                  label="Decrease font size"
                  onClick={() => onFontSizeChange(fontSize - 1)}
                  disabled={fontSize <= MIN_FONT_SIZE}
                >
                  <Minus className="h-4 w-4" aria-hidden="true" />
                </StepButton>
                <span className="w-10 text-center text-sm font-semibold tabular-nums text-reader-text">
                  {fontSize}
                </span>
                <StepButton
                  label="Increase font size"
                  onClick={() => onFontSizeChange(fontSize + 1)}
                  disabled={fontSize >= MAX_FONT_SIZE}
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                </StepButton>
              </div>
            </div>
            <div className="mt-2.5 h-1 overflow-hidden rounded-full bg-white/[0.08]" aria-hidden="true">
              <div
                className="h-full rounded-full bg-reader-accent transition-[width] duration-200"
                style={{ width: `${fontPercent}%` }}
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-reader-muted">
                  Line spacing
                </p>
                <p className="mt-0.5 text-xs tabular-nums text-reader-muted">
                  {lineHeight.toFixed(2)}
                </p>
              </div>
              <div
                className="flex items-center gap-1"
                role="group"
                aria-label="Line spacing"
              >
                <StepButton
                  label="Decrease line spacing"
                  onClick={() => onLineHeightChange(roundLineHeight(lineHeight - LINE_HEIGHT_STEP))}
                  disabled={lineHeight <= MIN_LINE_HEIGHT + 0.001}
                >
                  <Minus className="h-4 w-4" aria-hidden="true" />
                </StepButton>
                <span className="w-10 text-center text-sm font-semibold tabular-nums text-reader-text">
                  {lineHeight.toFixed(2)}
                </span>
                <StepButton
                  label="Increase line spacing"
                  onClick={() => onLineHeightChange(roundLineHeight(lineHeight + LINE_HEIGHT_STEP))}
                  disabled={lineHeight >= MAX_LINE_HEIGHT - 0.001}
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                </StepButton>
              </div>
            </div>
            <div className="mt-2.5 h-1 overflow-hidden rounded-full bg-white/[0.08]" aria-hidden="true">
              <div
                className="h-full rounded-full bg-reader-accent transition-[width] duration-200"
                style={{ width: `${linePercent}%` }}
              />
            </div>
          </div>

          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-reader-muted">
              Typeface
            </p>
            <div
              className="mt-2 grid grid-cols-2 gap-1 rounded-xl border border-white/[0.08] bg-reader-panel-2 p-1"
              role="group"
              aria-label="Typeface"
            >
              {READER_FONT_FAMILIES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onFontFamilyChange(item.id)}
                  aria-pressed={fontFamily === item.id}
                  className={cn(
                    "h-10 rounded-lg text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-reader-accent",
                    fontFamily === item.id
                      ? "bg-reader-accent text-white shadow-sm"
                      : "text-reader-muted hover:text-reader-text"
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-reader-muted">
              Serif uses Lora for book text. Hindi always uses Noto Sans Devanagari.
            </p>
          </div>

          {isPdfBook ? (
            <div className="border-t border-white/[0.08] pt-4">
              <button
                type="button"
                onClick={onReextract}
                disabled={reextractPending}
                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-white/[0.08] bg-reader-panel-2 px-4 py-2.5 text-xs font-semibold text-reader-text transition-colors hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-reader-accent disabled:cursor-not-allowed disabled:opacity-50"
              >
                <RefreshCw
                  className={cn("h-3.5 w-3.5", reextractPending && "animate-spin")}
                  aria-hidden="true"
                />
                {reextractPending ? "Re-extracting text…" : "Re-extract text from PDF"}
              </button>
              {reextractSuccess ? (
                <p className="mt-2 text-xs text-reader-success" role="status">
                  Readable text refreshed from the PDF.
                </p>
              ) : null}
              {reextractError ? (
                <p className="mt-2 break-words text-xs text-reader-danger" role="alert">
                  {reextractError}
                </p>
              ) : null}
              <p className="mt-1.5 text-[11px] leading-relaxed text-reader-muted">
                Rebuilds the book text from the original PDF. Saved vocabulary stays.
              </p>
            </div>
          ) : null}

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-white/[0.08] pt-4 text-[11px] text-reader-muted">
            <span>← → pages</span>
            <span className="h-1 w-1 rounded-full bg-white/20" aria-hidden="true" />
            <span>Ctrl +/− zoom</span>
            <span className="h-1 w-1 rounded-full bg-white/20" aria-hidden="true" />
            <span>F fullscreen</span>
          </div>
        </div>
      </div>
    </>
  );
}
