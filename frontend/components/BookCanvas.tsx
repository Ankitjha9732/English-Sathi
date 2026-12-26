"use client";

import dynamic from "next/dynamic";
import type {
  CSSProperties,
  MouseEvent as ReactMouseEvent,
  RefObject,
  TouchEvent as ReactTouchEvent,
} from "react";
import { ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import type { PdfZoomMode, ReaderFontFamily, ReaderTheme } from "@/lib/reader";
import { cn } from "@/lib/utils";

const PdfViewer = dynamic(() => import("@/components/PdfViewer"), {
  ssr: false,
  loading: () => <PdfLoadingSkeleton />,
});

function PdfLoadingSkeleton() {
  return (
    <div
      className="mx-auto aspect-[8.5/11] w-full max-w-[680px] animate-pulse rounded-[10px] border border-[color:var(--canvas-border)] bg-[color:var(--canvas-hover)]"
      aria-hidden="true"
    />
  );
}

interface BookCanvasProps {
  bookId: number;
  fileUrl: string;
  language: string;
  bookTitle: string;
  chapterTitle: string;
  paragraphs: string[];
  showOriginal: boolean;
  fallbackToOriginal: boolean;
  page: number;
  totalPages: number;
  pageLoading: boolean;
  pageError: unknown;
  onRetryPage: () => void;
  fontSize: number;
  lineHeight: number;
  fontFamily: ReaderFontFamily;
  theme: ReaderTheme;
  viewportRef: RefObject<HTMLDivElement>;
  onViewportClick: (event: ReactMouseEvent<HTMLDivElement>) => void;
  onTouchStart: (event: ReactTouchEvent<HTMLDivElement>) => void;
  onTouchMove: (event: ReactTouchEvent<HTMLDivElement>) => void;
  onTouchEnd: (event: ReactTouchEvent<HTMLDivElement>) => void;
  pdfZoomMode: PdfZoomMode;
  pdfZoomScale: number;
  onPdfLoadSuccess: (numPages: number) => void;
  onPdfEffectiveScaleChange: (scale: number) => void;
  onPrev: () => void;
  onNext: () => void;
  onGoToPage: (page: number) => void;
}

function TextSkeleton() {
  return (
    <div className="space-y-5" aria-hidden="true">
      <div className="h-3 w-24 animate-pulse rounded-full bg-[color:var(--canvas-skeleton)]" />
      <div className="h-9 w-3/4 animate-pulse rounded-lg bg-[color:var(--canvas-skeleton)]" />
      <div className="h-px w-12 bg-reader-accent/60" />
      <div className="space-y-3 pt-2">
        {[100, 96, 88, 100, 72, 94, 84, 60, 98, 90, 66].map((width, index) => (
          <div
            key={index}
            className="h-4 animate-pulse rounded-full bg-[color:var(--canvas-skeleton)]"
            style={{ width: `${width}%` }}
          />
        ))}
      </div>
    </div>
  );
}

export default function BookCanvas({
  bookId,
  fileUrl,
  language,
  bookTitle,
  chapterTitle,
  paragraphs,
  showOriginal,
  fallbackToOriginal,
  page,
  totalPages,
  pageLoading,
  pageError,
  onRetryPage,
  fontSize,
  lineHeight,
  fontFamily,
  theme,
  viewportRef,
  onViewportClick,
  onTouchStart,
  onTouchMove,
  onTouchEnd,
  pdfZoomMode,
  pdfZoomScale,
  onPdfLoadSuccess,
  onPdfEffectiveScaleChange,
  onPrev,
  onNext,
  onGoToPage,
}: BookCanvasProps) {
  const progressPercent = Math.max(
    0,
    Math.min(100, Math.round((page / Math.max(1, totalPages)) * 100))
  );
  const bodyFontClass =
    language === "hi"
      ? "font-reader-hindi"
      : fontFamily === "sans"
        ? "font-reader-ui"
        : "font-reader-serif";
  const pageErrorText =
    pageError instanceof Error
      ? pageError.message
      : "Could not load this page.";

  return (
    <section
      aria-label="Book page"
      className="flex min-h-0 min-w-0 flex-1 flex-col"
    >
      <div
        data-canvas-theme={theme}
        className="reader-canvas relative flex h-full min-h-0 flex-col overflow-hidden rounded-[22px] border border-white/[0.08] bg-[color:var(--canvas-bg)] text-[color:var(--canvas-text)] shadow-reader-card transition-colors duration-200"
      >
        <div
          ref={viewportRef}
          onClick={onViewportClick}
          onTouchStart={onTouchStart}
          onTouchMove={onTouchMove}
          onTouchEnd={onTouchEnd}
          className={cn(
            "reader-scroll relative min-h-0 flex-1",
            showOriginal
              ? "overflow-auto"
              : "reader-swipe overflow-y-auto overflow-x-hidden"
          )}
        >
          {showOriginal ? (
            <div
              className={cn(
                "flex min-h-full w-max min-w-full flex-col items-center p-4",
                pdfZoomMode === "fit-page" ? "justify-center" : "justify-start"
              )}
            >
              <PdfViewer
                fileUrl={fileUrl}
                pageNumber={page}
                zoomMode={pdfZoomMode}
                zoomScale={pdfZoomScale}
                viewportRef={viewportRef}
                onDocumentLoadSuccess={onPdfLoadSuccess}
                onEffectiveScaleChange={onPdfEffectiveScaleChange}
              />
            </div>
          ) : (
            <article className="mx-auto w-full max-w-[70ch] px-6 py-10 md:px-12">
              {pageLoading ? (
                <TextSkeleton />
              ) : pageError ? (
                <div
                  role="alert"
                  className="rounded-2xl border border-reader-danger/30 bg-reader-danger/10 p-5 text-sm text-reader-danger"
                >
                  <p className="break-words">{pageErrorText}</p>
                  <button
                    type="button"
                    onClick={onRetryPage}
                    className="mt-4 inline-flex h-10 items-center gap-2 rounded-xl border border-reader-danger/30 bg-black/10 px-3.5 text-xs font-semibold text-reader-danger transition-colors hover:bg-reader-danger/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-reader-accent"
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    Retry
                  </button>
                </div>
              ) : (
                <>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-reader-accent">
                    {bookTitle}
                  </p>
                  <h1 className="mt-3 break-words font-reader-serif text-[32px] font-medium leading-[1.12] tracking-[-0.01em] text-[color:var(--canvas-text)] [overflow-wrap:anywhere] md:text-[40px]">
                    {chapterTitle}
                  </h1>
                  <div className="mt-6 h-px w-12 bg-reader-accent/70" aria-hidden="true" />
                  <div
                    className={cn(
                      "mt-8 break-words text-left tracking-[0.002em] text-[color:var(--canvas-text)]",
                      bodyFontClass
                    )}
                    style={{ fontSize: `${fontSize}px`, lineHeight }}
                  >
                    {paragraphs.length > 0 ? (
                      <div className="space-y-5">
                        {paragraphs.map((paragraph, index) => (
                          <p
                            key={index}
                            className="whitespace-pre-wrap break-words [overflow-wrap:anywhere]"
                          >
                            {paragraph}
                          </p>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-[color:var(--canvas-muted)]">
                        This page has no readable text yet.
                      </p>
                    )}
                  </div>
                </>
              )}
            </article>
          )}
        </div>

        {showOriginal && fallbackToOriginal && !pageLoading ? (
          <div className="pointer-events-none absolute left-1/2 top-3 z-20 w-max max-w-[calc(100%-1.5rem)] -translate-x-1/2 rounded-full border border-white/10 bg-reader-bg/90 px-3.5 py-1.5 text-center text-[11px] font-medium text-reader-text shadow-lg backdrop-blur">
            No readable text on this page — showing the original PDF.
          </div>
        ) : null}

        <footer className="flex h-14 shrink-0 items-center justify-between gap-2 border-t border-[color:var(--canvas-border)] px-3 md:gap-4 md:px-4">
          <button
            type="button"
            onClick={onPrev}
            disabled={page <= 1}
            aria-label="Previous page"
            title="Previous page"
            className="inline-flex h-10 shrink-0 items-center gap-1 rounded-xl border border-[color:var(--canvas-border)] bg-[color:var(--canvas-hover)] px-2.5 text-xs font-medium text-[color:var(--canvas-text)] transition-colors hover:bg-[color:var(--canvas-inset)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-reader-accent disabled:cursor-not-allowed disabled:opacity-35 sm:px-3"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Prev</span>
          </button>

          <div className="flex min-w-0 flex-1 flex-col items-center">
            <p
              className="text-center text-[11px] font-medium tabular-nums text-[color:var(--canvas-muted)]"
              aria-live="polite"
            >
              <span className="font-semibold text-[color:var(--canvas-text)]">Page {page}</span> of{" "}
              {totalPages}
            </p>
            <input
              type="range"
              min={1}
              max={Math.max(1, totalPages)}
              step={1}
              value={Math.min(page, Math.max(1, totalPages))}
              disabled={totalPages <= 1}
              onChange={(event) => onGoToPage(Number(event.target.value))}
              className="reader-progress w-full max-w-[380px]"
              style={{ "--progress": `${progressPercent}%` } as CSSProperties}
              aria-label="Page"
              aria-valuetext={`Page ${page} of ${totalPages}`}
            />
          </div>

          <button
            type="button"
            onClick={onNext}
            disabled={page >= totalPages}
            aria-label="Next page"
            title="Next page"
            className="inline-flex h-10 shrink-0 items-center gap-1 rounded-xl border border-[color:var(--canvas-border)] bg-[color:var(--canvas-hover)] px-2.5 text-xs font-medium text-[color:var(--canvas-text)] transition-colors hover:bg-[color:var(--canvas-inset)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-reader-accent disabled:cursor-not-allowed disabled:opacity-35 sm:px-3"
          >
            <span className="hidden sm:inline">Next</span>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </footer>
      </div>
    </section>
  );
}
