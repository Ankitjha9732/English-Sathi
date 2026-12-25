"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Maximize2, Minimize2, PanelRightClose, PanelRightOpen } from "lucide-react";
import { bookFileUrl, getBook, getPage } from "@/lib/api";
import SidebarContent, { ReaderSelection } from "@/components/SidebarContent";
import type { PdfZoomMode } from "@/components/PdfPageView";
import { useFullscreen } from "@/hooks/useFullscreen";
import { cn } from "@/lib/utils";
import {
  ArrowLeftIcon,
  BookOpenIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  MoonIcon,
  SunIcon,
} from "@/components/Icons";

const MIN_FONT_SIZE = 14;
const MAX_FONT_SIZE = 24;
const DEFAULT_FONT_SIZE = 18;
const FONT_KEY = "english-sathi:reader-font-size";
const THEME_KEY = "english-sathi:reader-theme";
const SIDEBAR_KEY = "reader:sidebarOpen";
const ZOOM_MIN = 0.4;
const ZOOM_MAX = 3;
const ZOOM_STEP = 0.1;

type ReaderTheme = "light" | "dark";

const PdfPageView = dynamic(() => import("@/components/PdfPageView"), {
  ssr: false,
  loading: () => <PdfLoadingSkeleton />,
});

function PdfLoadingSkeleton() {
  return (
    <div
      className="mx-auto aspect-[8.5/11] animate-pulse rounded-[6px] border border-line bg-surface-2"
      style={{ width: "min(680px, calc(100vw - 64px))" }}
      aria-hidden="true"
    />
  );
}

export default function Reader({ bookId }: { bookId: number }) {
  const [page, setPage] = useState(1);
  const [selection, setSelection] = useState<ReaderSelection | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [fontSize, setFontSize] = useState(DEFAULT_FONT_SIZE);
  const [theme, setTheme] = useState<ReaderTheme>("light");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [zoomMode, setZoomMode] = useState<PdfZoomMode>("fit-width");
  const [zoomScale, setZoomScale] = useState(1);
  const [fitPageRatio, setFitPageRatio] = useState(1);
  const [pdfNumPages, setPdfNumPages] = useState<number | null>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const asideRef = useRef<HTMLElement>(null);
  const { ref: shellRef, isFullscreen, toggle: toggleFullscreen, cssFallback } =
    useFullscreen<HTMLDivElement>();

  const updateSidebarOpen = useCallback((open: boolean) => {
    setSidebarOpen(open);
    try {
      window.localStorage.setItem(SIDEBAR_KEY, String(open));
    } catch {
      // localStorage unavailable — the toggle still works for this session.
    }
  }, []);

  const activeZoom =
    zoomMode === "fit-page" ? fitPageRatio : zoomMode === "custom" ? zoomScale : 1;
  const zoomPercent = Math.round(activeZoom * 100);

  const stepZoom = useCallback(
    (delta: number) => {
      const next = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, activeZoom + delta));
      setZoomMode("custom");
      setZoomScale(Math.round(next * 100) / 100);
    },
    [activeZoom]
  );

  const resetZoom = useCallback(() => {
    setZoomMode("fit-width");
    setZoomScale(1);
  }, []);

  const bookQuery = useQuery({
    queryKey: ["book", bookId],
    queryFn: () => getBook(bookId),
    retry: false,
  });

  const pageQuery = useQuery({
    queryKey: ["page", bookId, page],
    queryFn: () => getPage(bookId, page),
    enabled: !!bookQuery.data,
    retry: false,
  });

  const isPdfBook = bookQuery.data?.file_type === "pdf";
  const totalPages = Math.max(
    1,
    isPdfBook && pdfNumPages ? pdfNumPages : bookQuery.data?.page_count ?? 1
  );

  const handlePdfLoadSuccess = useCallback((numPages: number) => {
    if (!Number.isFinite(numPages) || numPages < 1) return;
    setPdfNumPages(numPages);
    setPage((current) => Math.min(Math.max(1, current), numPages));
  }, []);

  // Restore reader preferences.
  useEffect(() => {
    try {
      const storedSize = Number(window.localStorage.getItem(FONT_KEY));
      if (
        Number.isFinite(storedSize) &&
        storedSize >= MIN_FONT_SIZE &&
        storedSize <= MAX_FONT_SIZE
      ) {
        setFontSize(Math.round(storedSize));
      }
      const storedTheme = window.localStorage.getItem(THEME_KEY);
      if (storedTheme === "dark" || storedTheme === "light") {
        setTheme(storedTheme);
      }
      if (window.localStorage.getItem(SIDEBAR_KEY) === "false") {
        setSidebarOpen(false);
      }
    } catch {
      // localStorage unavailable — keep defaults.
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(FONT_KEY, String(fontSize));
    } catch {
      // ignore
    }
  }, [fontSize]);

  useEffect(() => {
    try {
      window.localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    if (asideRef.current) asideRef.current.inert = !sidebarOpen;
  }, [sidebarOpen]);

  const content = pageQuery.data?.content ?? "";
  const paragraphs = useMemo(
    () =>
      content
        .split(/\n+/)
        .map((paragraph) => paragraph.trim())
        .filter(Boolean),
    [content]
  );

  // Scroll only the text panel back to the top when the page changes.
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0, left: 0 });
  }, [page]);

  const clearSelection = useCallback(() => {
    setSelection(null);
    setSheetOpen(false);
    if (typeof window !== "undefined") window.getSelection()?.removeAllRanges();
  }, []);

  const goToPage = useCallback(
    (next: number) => {
      clearSelection();
      setPage(next);
    },
    [clearSelection]
  );

  // Capture selections made inside the book text only — never the sidebar or controls.
  const captureSelection = useCallback(() => {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed) return;
    const root = contentRef.current;
    if (!root) return;
    const anchorNode = sel.anchorNode;
    const focusNode = sel.focusNode;
    if (
      !anchorNode ||
      !focusNode ||
      !root.contains(anchorNode) ||
      !root.contains(focusNode)
    ) {
      return;
    }

    const text = sel.toString().replace(/\s+/g, " ").trim();
    if (!text) return;

    const clipped = text.slice(0, 1000);
    const type: "word" | "sentence" = /\s/.test(clipped) ? "sentence" : "word";

    const flat = content.replace(/\s+/g, " ");
    const position = flat.indexOf(clipped.slice(0, 60));
    let excerpt = clipped;
    if (position >= 0) {
      const start = Math.max(0, position - 80);
      const end = Math.min(flat.length, position + clipped.length + 80);
      excerpt = `${start > 0 ? "…" : ""}${flat.slice(start, end)}${end < flat.length ? "…" : ""}`;
    }

    setSelection({ text: clipped, type, excerpt });
    setSheetOpen(true);
    if (!sidebarOpen) updateSidebarOpen(true);
  }, [content, sidebarOpen, updateSidebarOpen]);

  // Keyboard: ← → turn pages, "f" toggles fullscreen, Ctrl/Cmd + − 0 control PDF zoom.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      const target = event.target instanceof Element ? event.target : null;
      const isTyping = !!target?.closest(
        "input, textarea, select, [contenteditable='true']"
      );

      if (event.metaKey || event.ctrlKey) {
        if (!event.altKey && isPdfBook && !isTyping) {
          if (event.key === "+" || event.key === "=") {
            event.preventDefault();
            stepZoom(ZOOM_STEP);
            return;
          }
          if (event.key === "-" || event.key === "_") {
            event.preventDefault();
            stepZoom(-ZOOM_STEP);
            return;
          }
          if (event.key === "0") {
            event.preventDefault();
            resetZoom();
            return;
          }
        }
        return;
      }
      if (event.altKey) return;

      if (event.key.toLowerCase() === "f" && !isTyping && !event.repeat) {
        event.preventDefault();
        toggleFullscreen();
        return;
      }

      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      if (sheetOpen) return;
      if (
        target &&
        target.closest(
          "input, textarea, select, [contenteditable='true'], [data-reader-sidebar]"
        )
      ) {
        return;
      }
      if (event.key === "ArrowLeft") {
        if (page > 1) {
          event.preventDefault();
          goToPage(page - 1);
        }
      } else if (page < totalPages) {
        event.preventDefault();
        goToPage(page + 1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    goToPage,
    isPdfBook,
    page,
    resetZoom,
    sheetOpen,
    stepZoom,
    toggleFullscreen,
    totalPages,
  ]);

  // Loading shell — matches the final layout so nothing shifts on load.
  if (bookQuery.isLoading) {
    return (
      <div className="h-[100dvh] w-full overflow-hidden bg-bg md:p-3">
        <div className="mx-auto flex h-full max-w-[1600px] flex-col overflow-hidden bg-surface md:rounded-[24px] md:border md:border-line md:shadow-sm">
          <div className="flex h-14 shrink-0 items-center gap-3 border-b border-line px-4 sm:px-5">
            <div className="h-8 w-8 animate-pulse rounded-full bg-surface-2" />
            <div className="h-4 w-40 animate-pulse rounded-full bg-surface-2" />
            <div className="ml-auto h-8 w-24 animate-pulse rounded-full bg-surface-2" />
          </div>
          <div className="flex min-h-0 flex-1">
            <div className="min-w-0 flex-1 overflow-hidden px-5 py-10 sm:px-8">
              <div className="mx-auto max-w-[68ch] space-y-4">
                <div className="h-3 w-16 animate-pulse rounded-full bg-surface-2" />
                {[100, 94, 98, 86, 100, 72, 96, 88, 64].map((width, index) => (
                  <div
                    key={index}
                    className="h-4 animate-pulse rounded-full bg-surface-2"
                    style={{ width: `${width}%` }}
                  />
                ))}
              </div>
            </div>
            <div className="hidden w-[320px] shrink-0 border-l border-line p-5 md:block lg:w-[340px] xl:w-[380px]">
              <div className="h-3 w-16 animate-pulse rounded-full bg-surface-2" />
              <div className="mt-3 h-7 w-36 animate-pulse rounded-full bg-surface-2" />
              <div className="mt-8 h-28 animate-pulse rounded-2xl bg-surface-2" />
            </div>
          </div>
          <div className="h-14 shrink-0 border-t border-line" />
        </div>
      </div>
    );
  }

  // Error shell.
  if (bookQuery.error || !bookQuery.data) {
    return (
      <div className="grid h-[100dvh] w-full place-items-center overflow-hidden bg-bg p-4">
        <div className="canvas w-full max-w-sm text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-accent-soft text-accent">
            <BookOpenIcon className="h-6 w-6" />
          </span>
          <h1 className="display mt-4 text-3xl text-ink">Could not open this book</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            {bookQuery.error instanceof Error
              ? bookQuery.error.message
              : "The book may have been deleted."}
          </p>
          <Link href="/library" className="pill pill-primary mt-5">
            Back to library
          </Link>
        </div>
      </div>
    );
  }

  const book = bookQuery.data;
  const progress = Math.min(100, Math.max(2, (page / totalPages) * 100));
  const isDark = theme === "dark";
  const inFullscreen = isFullscreen || cssFallback;

  return (
    <div className="h-[100dvh] w-full overflow-hidden bg-bg md:p-3">
      <div
        ref={shellRef}
        className={cn(
          "mx-auto flex w-full flex-col overflow-hidden bg-surface",
          inFullscreen ? "h-[100dvh] max-w-none" : "h-full max-w-[1600px]",
          !inFullscreen && "md:rounded-[24px] md:border md:border-line md:shadow-sm",
          cssFallback && "fixed inset-0 z-[60]"
        )}
      >
        {/* Top bar */}
        <header className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-line bg-surface px-2.5 sm:gap-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <Link
              href="/library"
              className="pill pill-outline !p-2"
              aria-label="Back to library"
              title="Back to library"
            >
              <ArrowLeftIcon className="h-4 w-4" />
            </Link>
            <div className="min-w-0">
              <p className="max-w-[120px] truncate text-sm font-semibold text-ink sm:max-w-[200px] lg:max-w-[320px]">
                {book.title}
              </p>
              <p className="hidden text-[11px] text-muted sm:block">
                {book.language === "hi" ? "हिंदी → English" : "English → हिंदी"}
              </p>
            </div>
            <span className="chip hidden shrink-0 sm:inline-flex">
              {book.language === "hi" ? "HI" : "EN"}
            </span>
            <span className="hidden shrink-0 text-xs tabular-nums text-muted md:inline">
              Page <span className="font-medium text-ink">{page}</span> of {totalPages}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {isPdfBook ? (
              <div
                className="flex items-center rounded-full border border-line bg-surface p-0.5"
                role="group"
                aria-label="PDF zoom"
              >
                <button
                  type="button"
                  onClick={() => stepZoom(-ZOOM_STEP)}
                  disabled={zoomMode === "custom" && zoomScale <= ZOOM_MIN}
                  className="grid h-9 w-9 place-items-center rounded-full text-base font-medium leading-none text-ink transition-colors hover:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-35 md:h-7 md:w-7 md:text-sm"
                  aria-label="Zoom out"
                  title="Zoom out"
                >
                  −
                </button>
                <button
                  type="button"
                  onClick={resetZoom}
                  className="h-9 min-w-10 rounded-full px-1 text-center text-[11px] font-medium tabular-nums text-muted transition-colors hover:bg-surface-2 hover:text-ink md:h-7 md:min-w-[52px]"
                  aria-label="Reset zoom to fit width"
                  title="Reset zoom to fit width"
                >
                  {zoomPercent}%
                </button>
                <button
                  type="button"
                  onClick={() => stepZoom(ZOOM_STEP)}
                  disabled={zoomMode === "custom" && zoomScale >= ZOOM_MAX}
                  className="grid h-9 w-9 place-items-center rounded-full text-base font-medium leading-none text-ink transition-colors hover:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-35 md:h-7 md:w-7 md:text-sm"
                  aria-label="Zoom in"
                  title="Zoom in"
                >
                  +
                </button>
                <span
                  className="mx-0.5 hidden h-5 w-px bg-line md:block"
                  aria-hidden="true"
                />
                <button
                  type="button"
                  onClick={() => setZoomMode("fit-width")}
                  aria-pressed={zoomMode === "fit-width"}
                  className={cn(
                    "hidden h-7 items-center rounded-full px-3 text-[11px] font-medium transition-colors md:inline-flex",
                    zoomMode === "fit-width"
                      ? "bg-ink text-white"
                      : "text-muted hover:bg-surface-2 hover:text-ink"
                  )}
                >
                  Fit width
                </button>
                <button
                  type="button"
                  onClick={() => setZoomMode("fit-page")}
                  aria-pressed={zoomMode === "fit-page"}
                  className={cn(
                    "hidden h-7 items-center rounded-full px-3 text-[11px] font-medium transition-colors md:inline-flex",
                    zoomMode === "fit-page"
                      ? "bg-ink text-white"
                      : "text-muted hover:bg-surface-2 hover:text-ink"
                  )}
                >
                  Fit page
                </button>
              </div>
            ) : (
              <div
                className="flex items-center rounded-full border border-line bg-surface p-0.5"
                role="group"
                aria-label="Reader font size"
              >
                <button
                  type="button"
                  onClick={() => setFontSize((value) => Math.max(MIN_FONT_SIZE, value - 1))}
                  disabled={fontSize <= MIN_FONT_SIZE}
                  className="grid h-7 w-7 place-items-center rounded-full text-xs font-medium text-ink transition-colors hover:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-35"
                  aria-label="Decrease font size"
                  title="Decrease font size"
                >
                  A−
                </button>
                <span className="hidden w-7 text-center text-[11px] tabular-nums text-muted sm:inline">
                  {fontSize}
                </span>
                <button
                  type="button"
                  onClick={() => setFontSize((value) => Math.min(MAX_FONT_SIZE, value + 1))}
                  disabled={fontSize >= MAX_FONT_SIZE}
                  className="grid h-7 w-7 place-items-center rounded-full text-sm font-medium text-ink transition-colors hover:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-35"
                  aria-label="Increase font size"
                  title="Increase font size"
                >
                  A+
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setTheme((value) => (value === "light" ? "dark" : "light"))}
              className="pill pill-outline !p-2"
              aria-label={isDark ? "Switch reader to light theme" : "Switch reader to dark theme"}
              title={isDark ? "Light reader theme" : "Dark reader theme"}
            >
              {isDark ? <SunIcon className="h-4 w-4" /> : <MoonIcon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => updateSidebarOpen(!sidebarOpen)}
              className="hidden rounded-full border border-line bg-surface p-2 text-ink transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface md:inline-flex"
              aria-label={sidebarOpen ? "Hide translator" : "Show translator"}
              aria-pressed={sidebarOpen}
              title={sidebarOpen ? "Hide translator" : "Show translator"}
            >
              {sidebarOpen ? (
                <PanelRightClose className="h-4 w-4" aria-hidden="true" />
              ) : (
                <PanelRightOpen className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              className="rounded-full border border-line bg-surface p-2 text-ink transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
              aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
              title={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
            >
              {isFullscreen ? (
                <Minimize2 className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Maximize2 className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setSheetOpen(true)}
              className="pill pill-outline !px-2.5 !py-1.5 text-[11px] font-semibold md:hidden"
              aria-label="Open translator"
            >
              A→<span className="font-hindi">अ</span>
            </button>
          </div>
        </header>

        {/* Main area */}
        <div className="flex min-h-0 flex-1">
          <section className="flex min-h-0 min-w-0 flex-1 flex-col" aria-label="Book page">
            {/* Text viewport — the only vertically scrolling book region */}
            <div
              ref={scrollRef}
              className={cn(
                "scroll-soft min-h-0 flex-1",
                isPdfBook ? "overflow-auto" : "overflow-y-auto overflow-x-hidden",
                isDark ? "reader-dark bg-[#151412]" : "bg-surface"
              )}
              onMouseUp={captureSelection}
              onTouchEnd={captureSelection}
              onKeyUp={(event) => {
                if (event.shiftKey || event.key.startsWith("Arrow")) captureSelection();
              }}
            >
              {isPdfBook ? (
                <div
                  ref={contentRef}
                  className="flex w-max min-w-full justify-center px-3 py-5 sm:px-8 sm:py-8"
                >
                  <PdfPageView
                    fileUrl={bookFileUrl(bookId)}
                    pageNumber={page}
                    zoomMode={zoomMode}
                    zoomScale={zoomScale}
                    viewportRef={scrollRef}
                    onDocumentLoadSuccess={handlePdfLoadSuccess}
                    onEffectiveScaleChange={setFitPageRatio}
                  />
                </div>
              ) : (
              <article className="mx-auto max-w-[68ch] px-5 py-8 sm:px-8 sm:py-10">
                {pageQuery.isLoading ? (
                  <div className="space-y-4" aria-hidden="true">
                    {[100, 96, 88, 100, 72, 94, 84, 60].map((width, index) => (
                      <div
                        key={index}
                        className={cn(
                          "h-4 animate-pulse rounded-full",
                          isDark ? "bg-white/10" : "bg-surface-2"
                        )}
                        style={{ width: `${width}%` }}
                      />
                    ))}
                  </div>
                ) : pageQuery.error ? (
                  <div
                    className="rounded-2xl border border-danger/25 bg-danger/5 p-5 text-sm text-danger"
                    role="alert"
                  >
                    <p>
                      {pageQuery.error instanceof Error
                        ? pageQuery.error.message
                        : "Could not load this page."}
                    </p>
                    <button
                      type="button"
                      className="pill pill-outline mt-3 !py-1.5 text-xs !text-ink"
                      onClick={() => pageQuery.refetch()}
                    >
                      Try again
                    </button>
                  </div>
                ) : paragraphs.length === 0 ? (
                  <p className="py-16 text-center text-sm text-muted">This page has no text.</p>
                ) : (
                  <>
                    <p
                      className={cn(
                        "mb-8 text-[11px] font-medium uppercase tracking-[0.2em]",
                        isDark ? "text-white/40" : "text-muted/70"
                      )}
                    >
                      Page {page}
                    </p>
                    <div
                      ref={contentRef}
                      style={{ fontSize: `${fontSize}px` }}
                      className={cn(
                        "select-text break-words font-reader leading-[1.75] tracking-[0.002em]",
                        isDark ? "text-[#ECE7DE]" : "text-ink"
                      )}
                    >
                      {paragraphs.map((paragraph, index) => (
                        <p
                          key={index}
                          className="mb-6 whitespace-pre-wrap break-words [overflow-wrap:anywhere] last:mb-0"
                        >
                          {paragraph}
                        </p>
                      ))}
                    </div>
                  </>
                )}
              </article>
              )}
            </div>

            {/* Bottom controls — pinned */}
            <footer className="relative flex h-14 shrink-0 items-center justify-between gap-3 border-t border-line bg-surface px-3 sm:px-5">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-line"
              >
                <div
                  className="h-full bg-accent transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <button
                type="button"
                className="pill pill-outline !px-3.5 !py-2"
                disabled={page <= 1}
                onClick={() => goToPage(Math.max(1, page - 1))}
                aria-label="Previous page"
              >
                <ChevronLeftIcon className="h-4 w-4" />
                <span className="hidden sm:inline">Prev</span>
              </button>
              <p className="text-xs tabular-nums text-muted" aria-live="polite">
                <span className="font-semibold text-ink">{page}</span> / {totalPages}
              </p>
              <button
                type="button"
                className="pill pill-outline !px-3.5 !py-2"
                disabled={page >= totalPages}
                onClick={() => goToPage(Math.min(totalPages, page + 1))}
                aria-label="Next page"
              >
                <span className="hidden sm:inline">Next</span>
                <ChevronRightIcon className="h-4 w-4" />
              </button>
            </footer>
          </section>

          {/* Desktop sidebar — fixed header, scrolling body, fixed footer */}
          <aside
            ref={asideRef}
            className={cn(
              "hidden h-full min-h-0 shrink-0 overflow-hidden transition-[width] duration-300 ease-out md:block",
              sidebarOpen ? "w-[320px] lg:w-[340px] xl:w-[380px]" : "w-0"
            )}
            aria-label="Translator"
            aria-hidden={!sidebarOpen}
          >
            <div
              className={cn(
                "flex h-full min-h-0 w-[320px] flex-col border-l border-line bg-surface transition-opacity duration-200 lg:w-[340px] xl:w-[380px]",
                sidebarOpen ? "opacity-100" : "pointer-events-none opacity-0"
              )}
            >
              <SidebarContent
                bookId={bookId}
                bookLanguage={book.language}
                selection={selection}
              />
            </div>
          </aside>
        </div>

        {/* Mobile bottom sheet — inside the shell so it stays visible in native & CSS fullscreen */}
        {sheetOpen && (
          <div
            className="fixed inset-0 z-40 md:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Translator"
          >
            <button
              type="button"
              className="absolute inset-0 h-full w-full cursor-default bg-ink/35 backdrop-blur-[2px]"
              onClick={() => setSheetOpen(false)}
              aria-label="Close translator"
            />
            <div className="absolute inset-x-0 bottom-0 flex max-h-[68dvh] animate-sheet-up flex-col overflow-hidden rounded-t-[24px] border-t border-line bg-surface shadow-lift">
              <div className="flex shrink-0 justify-center pb-1 pt-2.5">
                <span className="h-1 w-10 rounded-full bg-line" aria-hidden="true" />
              </div>
              <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
                <SidebarContent
                  bookId={bookId}
                  bookLanguage={book.language}
                  selection={selection}
                  onClose={() => setSheetOpen(false)}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
