"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type {
  MouseEvent as ReactMouseEvent,
  TouchEvent as ReactTouchEvent,
} from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BookOpen, RefreshCw } from "lucide-react";
import { bookFileUrl, getBook, getPage, reExtractBook } from "@/lib/api";
import BookCanvas from "@/components/BookCanvas";
import ReaderToc from "@/components/ReaderToc";
import ReaderTopBar, { titleForDisplay } from "@/components/ReaderTopBar";
import ReadingSettingsPanel from "@/components/ReadingSettingsPanel";
import SidebarContent, { ReaderSelection } from "@/components/SidebarContent";
import { useBookOutline } from "@/hooks/useBookOutline";
import { useFullscreen } from "@/hooks/useFullscreen";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { useIsMobile } from "@/hooks/useMediaQuery";
import { useVisitedPages } from "@/hooks/useVisitedPages";
import { extractHeadingFromPage, outlineTitleForPage } from "@/lib/bookOutline";
import type { OutlineItem } from "@/lib/bookOutline";
import {
  BOOKMARKS_KEY_PREFIX,
  DEFAULT_FONT_SIZE_DESKTOP,
  DEFAULT_FONT_SIZE_MOBILE,
  DEFAULT_HINDI_LINE_HEIGHT,
  DEFAULT_LINE_HEIGHT,
  FAMILY_KEY,
  FONT_KEY,
  LINE_HEIGHT_KEY,
  LINE_HEIGHT_STEP,
  MAX_FONT_SIZE,
  MAX_LINE_HEIGHT,
  MIN_FONT_SIZE,
  MIN_LINE_HEIGHT,
  PAGE_KEY_PREFIX,
  SELECTION_DEBOUNCE_MS,
  SIDEBAR_KEY,
  THEME_KEY,
  TOC_KEY,
  ZOOM_MAX,
  ZOOM_MIN,
  ZOOM_STEP,
  clamp,
  defaultFontSizeForViewport,
  roundLineHeight,
} from "@/lib/reader";
import type { PdfZoomMode, ReaderFontFamily, ReaderTheme, ReadingMode } from "@/lib/reader";
import { cn } from "@/lib/utils";

const WORD_CHAR_RE = /[A-Za-z0-9\u00C0-\u024F\u0900-\u097F'’\-]/;
const EDGE_PUNCT_RE = /['’\-]/;

function isMobileViewport(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches;
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function wordAtPoint(x: number, y: number): { word: string; range: Range } | null {
  const doc = document as Document & {
    caretRangeFromPoint?: (x: number, y: number) => Range | null;
    caretPositionFromPoint?: (
      x: number,
      y: number
    ) => { offsetNode: Node; offset: number } | null;
  };
  let node: Node | null = null;
  let offset = 0;
  if (typeof doc.caretPositionFromPoint === "function") {
    const position = doc.caretPositionFromPoint(x, y);
    if (position) {
      node = position.offsetNode;
      offset = position.offset;
    }
  } else if (typeof doc.caretRangeFromPoint === "function") {
    const range = doc.caretRangeFromPoint(x, y);
    if (range) {
      node = range.startContainer;
      offset = range.startOffset;
    }
  }
  if (!node || node.nodeType !== Node.TEXT_NODE) return null;
  const text = node.textContent ?? "";
  if (!text) return null;

  let index = clamp(offset, 0, text.length - 1);
  if (!WORD_CHAR_RE.test(text[index])) {
    if (index > 0 && WORD_CHAR_RE.test(text[index - 1])) {
      index -= 1;
    } else {
      let found = -1;
      for (let distance = 1; distance <= 2; distance += 1) {
        if (index + distance < text.length && WORD_CHAR_RE.test(text[index + distance])) {
          found = index + distance;
          break;
        }
        if (index - distance >= 0 && WORD_CHAR_RE.test(text[index - distance])) {
          found = index - distance;
          break;
        }
      }
      if (found < 0) return null;
      index = found;
    }
  }

  let start = index;
  let end = index + 1;
  while (start > 0 && WORD_CHAR_RE.test(text[start - 1])) start -= 1;
  while (end < text.length && WORD_CHAR_RE.test(text[end])) end += 1;
  while (start < end && EDGE_PUNCT_RE.test(text[start])) start += 1;
  while (end > start && EDGE_PUNCT_RE.test(text[end - 1])) end -= 1;

  const word = text.slice(start, end).trim();
  if (!word) return null;

  const range = document.createRange();
  range.setStart(node, start);
  range.setEnd(node, end);
  const rect = range.getBoundingClientRect();
  if (!rect || rect.width === 0 || rect.height === 0) return null;
  const toleranceX = 4;
  const toleranceY = 4;
  if (
    x < rect.left - toleranceX ||
    x > rect.right + toleranceX ||
    y < rect.top - toleranceY ||
    y > rect.bottom + toleranceY
  ) {
    return null;
  }
  return { word, range };
}

export default function Reader({ bookId }: { bookId: number }) {
  const queryClient = useQueryClient();
  const isMobile = useIsMobile();

  const [page, setPage] = useState(1);
  const [selection, setSelection] = useState<ReaderSelection | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [mobileTocOpen, setMobileTocOpen] = useState(false);
  const [fontSize, setFontSize] = useState(DEFAULT_FONT_SIZE_MOBILE);
  const [lineHeight, setLineHeight] = useState(DEFAULT_LINE_HEIGHT);
  const [fontFamily, setFontFamily] = useState<ReaderFontFamily>("serif");
  const [theme, setTheme] = useState<ReaderTheme>("dark");
  const [mode, setMode] = useState<ReadingMode>("read");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [overflowOpen, setOverflowOpen] = useState(false);
  const [zoomMode, setZoomMode] = useState<PdfZoomMode>("fit-width");
  const [zoomScale, setZoomScale] = useState(1);
  const [fitPageRatio, setFitPageRatio] = useState(1);
  const [pdfNumPages, setPdfNumPages] = useState<number | null>(null);
  const [prefsLoaded, setPrefsLoaded] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [tocOpen, setTocOpen] = useState(true);
  const [bookmarks, setBookmarks] = useLocalStorage<number[]>(
    `${BOOKMARKS_KEY_PREFIX}${bookId}`,
    []
  );

  const scrollRef = useRef<HTMLDivElement>(null);
  const tocAsideRef = useRef<HTMLElement>(null);
  const sidebarAsideRef = useRef<HTMLElement>(null);
  const selectionRef = useRef<ReaderSelection | null>(null);
  const fontTouchedRef = useRef(false);
  const lineHeightTouchedRef = useRef(false);
  const fontFamilyTouchedRef = useRef(false);
  const suppressClickUntilRef = useRef(0);
  const lastSelectionSetAtRef = useRef(0);
  const touchStartRef = useRef<{ x: number; y: number; time: number; active: boolean } | null>(
    null
  );
  const { ref: shellRef, isFullscreen, toggle: toggleFullscreen, cssFallback } =
    useFullscreen<HTMLDivElement>();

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

  const outlineQuery = useBookOutline(bookId, bookQuery.data?.page_count ?? 0, !!bookQuery.data);
  const { visited, markVisited } = useVisitedPages(bookId);

  const reextractMutation = useMutation({
    mutationFn: () => reExtractBook(bookId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["book", bookId] });
      queryClient.invalidateQueries({ queryKey: ["page", bookId] });
      queryClient.invalidateQueries({ queryKey: ["books"] });
      queryClient.invalidateQueries({ queryKey: ["book-outline", bookId] });
    },
  });

  const isPdfBook = bookQuery.data?.file_type === "pdf";
  const basePageCount = bookQuery.data?.page_count ?? 1;
  const knownTotalPages = bookQuery.data
    ? Math.max(1, isPdfBook && pdfNumPages ? pdfNumPages : basePageCount)
    : null;
  const totalPages = knownTotalPages ?? 1;

  const activeZoom =
    zoomMode === "fit-page" ? fitPageRatio : zoomMode === "custom" ? zoomScale : 1;
  const zoomPercent = Math.max(1, Math.round(activeZoom * 100));
  const zoomOutDisabled = zoomMode === "custom" && zoomScale <= ZOOM_MIN;
  const zoomInDisabled = zoomMode === "custom" && zoomScale >= ZOOM_MAX;

  const content = pageQuery.data?.content ?? "";
  const headingInfo = useMemo(() => extractHeadingFromPage(content), [content]);
  const outline = outlineQuery.outline;
  const outlineTitle = outline ? outlineTitleForPage(outline, page) : null;
  const chapterTitle = headingInfo.heading ?? outlineTitle ?? `Page ${page}`;
  const displayBody = headingInfo.heading ? headingInfo.body : content;
  const paragraphs = useMemo(
    () =>
      displayBody
        .split(/\n+/)
        .map((paragraph) => paragraph.trim())
        .filter(Boolean),
    [displayBody]
  );
  const hasText = content.trim().length > 0;
  const fallbackToOriginal = isPdfBook && pageQuery.isSuccess && !hasText;
  const showOriginal = isPdfBook && (mode === "original" || fallbackToOriginal);
  const displayMode: ReadingMode = showOriginal ? "original" : "read";

  const bookmarksList = Array.isArray(bookmarks) ? bookmarks : [];
  const bookmarked = bookmarksList.includes(page);

  const fallbackTocItems = useMemo<OutlineItem[]>(() => {
    const count = Math.max(1, basePageCount);
    return Array.from({ length: count }, (_, index) => ({
      id: `page-${index + 1}`,
      title: `Page ${index + 1}`,
      page: index + 1,
      endPage: index + 1,
      kind: "page" as const,
    }));
  }, [basePageCount]);
  const tocItems = outline?.items ?? fallbackTocItems;
  const tocChaptered = outline?.chaptered ?? false;

  const updateSidebarOpen = useCallback(
    (open: boolean) => {
      setSidebarOpen(open);
    },
    [setSidebarOpen]
  );

  const updateTocOpen = useCallback(
    (open: boolean) => {
      setTocOpen(open);
    },
    [setTocOpen]
  );

  const stepZoom = useCallback(
    (delta: number) => {
      const next = clamp(activeZoom + delta, ZOOM_MIN, ZOOM_MAX);
      setZoomMode("custom");
      setZoomScale(Math.round(next * 100) / 100);
    },
    [activeZoom]
  );

  const resetZoom = useCallback(() => {
    setZoomMode("fit-width");
    setZoomScale(1);
  }, []);

  const fitWidth = useCallback(() => {
    setZoomMode("fit-width");
    setZoomScale(1);
  }, []);

  const fitPage = useCallback(() => {
    setZoomMode("fit-page");
  }, []);

  const zoomIn = useCallback(() => stepZoom(ZOOM_STEP), [stepZoom]);
  const zoomOut = useCallback(() => stepZoom(-ZOOM_STEP), [stepZoom]);

  const changeFontSize = useCallback((next: number) => {
    fontTouchedRef.current = true;
    setFontSize(clamp(Math.round(next), MIN_FONT_SIZE, MAX_FONT_SIZE));
  }, []);

  const increaseFont = useCallback(() => {
    fontTouchedRef.current = true;
    setFontSize((current) => clamp(current + 1, MIN_FONT_SIZE, MAX_FONT_SIZE));
  }, []);

  const decreaseFont = useCallback(() => {
    fontTouchedRef.current = true;
    setFontSize((current) => clamp(current - 1, MIN_FONT_SIZE, MAX_FONT_SIZE));
  }, []);

  const resetFont = useCallback(() => {
    fontTouchedRef.current = true;
    setFontSize(defaultFontSizeForViewport());
  }, []);

  const changeLineHeight = useCallback((next: number) => {
    lineHeightTouchedRef.current = true;
    setLineHeight(roundLineHeight(next));
  }, []);

  const changeFontFamily = useCallback((next: ReaderFontFamily) => {
    fontFamilyTouchedRef.current = true;
    setFontFamily(next);
  }, []);

  const changeTheme = useCallback((next: ReaderTheme) => {
    setTheme(next);
  }, []);

  const clearSelection = useCallback(() => {
    selectionRef.current = null;
    setSelection(null);
    setSheetOpen(false);
    lastSelectionSetAtRef.current = 0;
    if (typeof window !== "undefined") window.getSelection()?.removeAllRanges();
  }, []);

  const closeSheet = useCallback(() => {
    setSheetOpen(false);
    if (typeof window !== "undefined") window.getSelection()?.removeAllRanges();
  }, []);

  const goToPage = useCallback(
    (next: number) => {
      const clamped = clamp(Math.round(next), 1, totalPages);
      clearSelection();
      if (clamped === page) scrollRef.current?.scrollTo({ top: 0, left: 0 });
      setPage(clamped);
    },
    [clearSelection, page, totalPages]
  );

  const goPrev = useCallback(() => goToPage(page - 1), [goToPage, page]);
  const goNext = useCallback(() => goToPage(page + 1), [goToPage, page]);

  const changeMode = useCallback(
    (next: ReadingMode) => {
      if (next === mode) return;
      clearSelection();
      setOverflowOpen(false);
      setMode(next);
    },
    [clearSelection, mode]
  );

  const buildSelection = useCallback(
    (rawText: string): ReaderSelection => {
      const text = rawText.slice(0, 1000);
      const type: "word" | "sentence" = /\s/.test(text) ? "sentence" : "word";
      const flat = content.replace(/\s+/g, " ");
      const position = flat.indexOf(text.slice(0, 60));
      let excerpt = text;
      if (position >= 0) {
        const start = Math.max(0, position - 80);
        const end = Math.min(flat.length, position + text.length + 80);
        excerpt = `${start > 0 ? "…" : ""}${flat.slice(start, end)}${end < flat.length ? "…" : ""}`;
      }
      return { text, type, excerpt };
    },
    [content]
  );

  const applySelection = useCallback(
    (value: ReaderSelection) => {
      const previous = selectionRef.current;
      const same =
        !!previous &&
        previous.text === value.text &&
        previous.type === value.type &&
        previous.excerpt === value.excerpt;
      if (!same) {
        selectionRef.current = value;
        setSelection(value);
      }
      lastSelectionSetAtRef.current = Date.now();
      if (!sidebarOpen) updateSidebarOpen(true);
      if (isMobileViewport()) setSheetOpen(true);
    },
    [sidebarOpen, updateSidebarOpen]
  );

  const captureSelection = useCallback(() => {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || sel.rangeCount === 0) return;
    const root = scrollRef.current;
    if (!root) return;
    const anchorNode = sel.anchorNode;
    const focusNode = sel.focusNode;
    if (!anchorNode || !focusNode || !root.contains(anchorNode) || !root.contains(focusNode)) {
      return;
    }
    const range = sel.getRangeAt(0);
    if (!root.contains(range.commonAncestorContainer)) return;
    const text = sel.toString().replace(/\s+/g, " ").trim();
    if (!text) return;
    applySelection(buildSelection(text));
  }, [applySelection, buildSelection]);

  const handleViewportClick = useCallback(
    (event: ReactMouseEvent<HTMLDivElement>) => {
      if (Date.now() < suppressClickUntilRef.current) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest("button, a, input, textarea, select, [data-no-tap]")) return;
      const root = scrollRef.current;
      if (!root) return;
      const sel = window.getSelection();
      if (
        sel &&
        !sel.isCollapsed &&
        sel.rangeCount > 0 &&
        root.contains(sel.getRangeAt(0).commonAncestorContainer)
      ) {
        return;
      }
      const hit = wordAtPoint(event.clientX, event.clientY);
      if (hit && root.contains(hit.range.startContainer)) {
        const word = hit.word.replace(/\s+/g, " ").trim();
        if (word) {
          sel?.removeAllRanges();
          sel?.addRange(hit.range);
          applySelection(buildSelection(word));
        }
      }
    },
    [applySelection, buildSelection]
  );

  const onViewportTouchStart = useCallback((event: ReactTouchEvent<HTMLDivElement>) => {
    if (event.touches.length !== 1) {
      touchStartRef.current = null;
      return;
    }
    const touch = event.touches[0];
    touchStartRef.current = {
      x: touch.clientX,
      y: touch.clientY,
      time: Date.now(),
      active: true,
    };
  }, []);

  const onViewportTouchMove = useCallback((event: ReactTouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    if (!start || !start.active) return;
    if (event.touches.length !== 1) {
      start.active = false;
      return;
    }
    const touch = event.touches[0];
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dy) > 14 && Math.abs(dy) > Math.abs(dx)) {
      start.active = false;
    }
  }, []);

  const onViewportTouchEnd = useCallback(
    (event: ReactTouchEvent<HTMLDivElement>) => {
      const start = touchStartRef.current;
      touchStartRef.current = null;
      if (!start || !start.active || showOriginal || sheetOpen) return;
      if (event.changedTouches.length === 0) return;
      const touch = event.changedTouches[0];
      const dx = touch.clientX - start.x;
      const dy = touch.clientY - start.y;
      const duration = Date.now() - start.time;
      const isHorizontalSwipe =
        Math.abs(dx) >= 56 && Math.abs(dx) > Math.abs(dy) * 1.4 && duration < 800;
      if (!isHorizontalSwipe) return;
      const sel = window.getSelection();
      if (sel && !sel.isCollapsed) {
        const root = scrollRef.current;
        if (
          root &&
          sel.rangeCount > 0 &&
          root.contains(sel.getRangeAt(0).commonAncestorContainer)
        ) {
          return;
        }
      }
      if (Date.now() - lastSelectionSetAtRef.current < 300) return;
      suppressClickUntilRef.current = Date.now() + 400;
      if (dx < 0) {
        if (page < totalPages) goToPage(page + 1);
      } else if (page > 1) {
        goToPage(page - 1);
      }
    },
    [goToPage, page, sheetOpen, showOriginal, totalPages]
  );

  const handleTocSelect = useCallback(
    (target: number) => {
      goToPage(target);
      setMobileTocOpen(false);
    },
    [goToPage]
  );

  const handleToggleToc = useCallback(() => {
    if (isMobileViewport()) {
      setMobileTocOpen((open) => !open);
      setOverflowOpen(false);
    } else {
      updateTocOpen(!tocOpen);
    }
  }, [tocOpen, updateTocOpen]);

  const handleToggleTranslator = useCallback(() => {
    setOverflowOpen(false);
    if (isMobileViewport()) {
      const next = !sheetOpen;
      setSheetOpen(next);
      if (next) updateSidebarOpen(true);
    } else {
      updateSidebarOpen(!sidebarOpen);
    }
  }, [sheetOpen, sidebarOpen, updateSidebarOpen]);

  const handleToggleSettings = useCallback(() => {
    setOverflowOpen(false);
    setSettingsOpen((open) => !open);
  }, []);

  const handleOpenSettingsFromMenu = useCallback(() => {
    setOverflowOpen(false);
    setSettingsOpen(true);
  }, []);

  const handleFullscreen = useCallback(() => {
    setOverflowOpen(false);
    toggleFullscreen();
  }, [toggleFullscreen]);

  const handleToggleBookmark = useCallback(() => {
    setBookmarks((previous) => {
      const list = Array.isArray(previous) ? previous : [];
      if (list.includes(page)) return list.filter((item) => item !== page);
      return [...list, page].sort((a, b) => a - b);
    });
  }, [page, setBookmarks]);

  const handlePdfLoadSuccess = useCallback((numPages: number) => {
    if (!Number.isFinite(numPages) || numPages < 1) return;
    setPdfNumPages(numPages);
    setPage((current) => Math.min(Math.max(1, current), numPages));
  }, []);

  const handleRetryPage = useCallback(() => {
    void pageQuery.refetch();
  }, [pageQuery]);

  // Restore reader preferences and the last page for this book.
  useEffect(() => {
    setPrefsLoaded(false);
    fontTouchedRef.current = false;
    lineHeightTouchedRef.current = false;
    fontFamilyTouchedRef.current = false;
    let nextPage = 1;
    try {
      const storedFontRaw = window.localStorage.getItem(FONT_KEY);
      if (storedFontRaw !== null) {
        const storedFont = Number(storedFontRaw);
        if (Number.isFinite(storedFont)) {
          fontTouchedRef.current = true;
          setFontSize(clamp(Math.round(storedFont), MIN_FONT_SIZE, MAX_FONT_SIZE));
        }
      } else if (window.innerWidth >= 768) {
        setFontSize(DEFAULT_FONT_SIZE_DESKTOP);
      } else {
        setFontSize(DEFAULT_FONT_SIZE_MOBILE);
      }

      const storedLineHeight = window.localStorage.getItem(LINE_HEIGHT_KEY);
      if (storedLineHeight !== null) {
        const parsed = Number(storedLineHeight);
        if (Number.isFinite(parsed)) {
          lineHeightTouchedRef.current = true;
          setLineHeight(roundLineHeight(parsed));
        }
      }

      const storedTheme = window.localStorage.getItem(THEME_KEY);
      if (storedTheme === "dark" || storedTheme === "sepia" || storedTheme === "light") {
        setTheme(storedTheme);
      } else if (storedTheme === "night") {
        setTheme("dark");
      } else if (storedTheme === "paper") {
        setTheme("sepia");
      }

      const storedFamily = window.localStorage.getItem(FAMILY_KEY);
      if (storedFamily === "serif" || storedFamily === "sans") {
        fontFamilyTouchedRef.current = true;
        setFontFamily(storedFamily);
      }

      const storedPage = Number(window.localStorage.getItem(`${PAGE_KEY_PREFIX}${bookId}`));
      if (Number.isFinite(storedPage) && storedPage >= 1) nextPage = Math.round(storedPage);
      window.localStorage.removeItem(SIDEBAR_KEY);
      window.localStorage.removeItem(TOC_KEY);
    } catch {
      // localStorage unavailable — keep defaults.
    }

    const mobileLayout = isMobileViewport();
    setTocOpen(true);
    setSidebarOpen(true);
    selectionRef.current = null;
    setSelection(null);
    setSheetOpen(mobileLayout);
    setMobileTocOpen(mobileLayout);
    setMode("read");
    setZoomMode("fit-width");
    setZoomScale(1);
    setFitPageRatio(1);
    setPdfNumPages(null);
    setPage(nextPage);
    setPrefsLoaded(true);
  }, [bookId]);

  useEffect(() => {
    if (!prefsLoaded || !fontTouchedRef.current) return;
    try {
      window.localStorage.setItem(FONT_KEY, String(fontSize));
    } catch {
      // ignore
    }
  }, [fontSize, prefsLoaded]);

  useEffect(() => {
    if (!prefsLoaded) return;
    try {
      window.localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme, prefsLoaded]);

  useEffect(() => {
    if (!prefsLoaded || !lineHeightTouchedRef.current) return;
    try {
      window.localStorage.setItem(LINE_HEIGHT_KEY, String(lineHeight));
    } catch {
      // ignore
    }
  }, [lineHeight, prefsLoaded]);

  useEffect(() => {
    if (!prefsLoaded || !fontFamilyTouchedRef.current) return;
    try {
      window.localStorage.setItem(FAMILY_KEY, fontFamily);
    } catch {
      // ignore
    }
  }, [fontFamily, prefsLoaded]);

  useEffect(() => {
    if (!bookQuery.data || lineHeightTouchedRef.current) return;
    setLineHeight(
      bookQuery.data.language === "hi" ? DEFAULT_HINDI_LINE_HEIGHT : DEFAULT_LINE_HEIGHT
    );
  }, [bookQuery.data]);

  useEffect(() => {
    if (!prefsLoaded) return;
    try {
      window.localStorage.setItem(`${PAGE_KEY_PREFIX}${bookId}`, String(page));
    } catch {
      // ignore
    }
  }, [bookId, page, prefsLoaded]);

  useEffect(() => {
    if (knownTotalPages === null) return;
    setPage((current) => clamp(current, 1, knownTotalPages));
  }, [knownTotalPages]);

  useEffect(() => {
    if (tocAsideRef.current) tocAsideRef.current.inert = !tocOpen;
  }, [tocOpen]);

  useEffect(() => {
    if (sidebarAsideRef.current) sidebarAsideRef.current.inert = !sidebarOpen;
  }, [sidebarOpen]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0, left: 0 });
  }, [page, mode, showOriginal]);

  useEffect(() => {
    if (!bookQuery.data) return;
    markVisited(page);
  }, [bookQuery.data, markVisited, page]);

  useEffect(() => {
    if (isMobileViewport()) return;
    setSheetOpen(false);
    setMobileTocOpen(false);
  }, [isMobile]);

  // Capture text selections (reflowed text and PDF text layer) with a debounced listener.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    const onSelectionChange = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        timer = null;
        captureSelection();
      }, SELECTION_DEBOUNCE_MS);
    };
    document.addEventListener("selectionchange", onSelectionChange);
    return () => {
      if (timer) clearTimeout(timer);
      document.removeEventListener("selectionchange", onSelectionChange);
    };
  }, [captureSelection]);

  // Keyboard: ← → turn pages, F toggles fullscreen, Ctrl/Cmd + − 0 zoom or font size.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      if (event.key === "Escape") {
        if (overflowOpen) {
          setOverflowOpen(false);
          return;
        }
        if (settingsOpen) {
          setSettingsOpen(false);
          return;
        }
        if (mobileTocOpen) {
          setMobileTocOpen(false);
          return;
        }
        if (sheetOpen) {
          closeSheet();
          return;
        }
        return;
      }
      const target = event.target instanceof Element ? event.target : null;
      const isTyping = !!target?.closest(
        "input, textarea, select, [contenteditable='true']"
      );

      if (event.metaKey || event.ctrlKey) {
        if (!event.altKey && !isTyping) {
          if (event.key === "+" || event.key === "=") {
            event.preventDefault();
            if (showOriginal) stepZoom(ZOOM_STEP);
            else increaseFont();
            return;
          }
          if (event.key === "-" || event.key === "_") {
            event.preventDefault();
            if (showOriginal) stepZoom(-ZOOM_STEP);
            else decreaseFont();
            return;
          }
          if (event.key === "0") {
            event.preventDefault();
            if (showOriginal) resetZoom();
            else resetFont();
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
      if (settingsOpen || overflowOpen || mobileTocOpen) return;
      if (sheetOpen && isMobileViewport()) return;
      if (
        target &&
        target.closest(
          "input, textarea, select, [contenteditable='true'], [data-reader-sidebar], [data-reader-toc]"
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
    closeSheet,
    decreaseFont,
    goToPage,
    increaseFont,
    mobileTocOpen,
    overflowOpen,
    page,
    resetFont,
    resetZoom,
    settingsOpen,
    sheetOpen,
    showOriginal,
    stepZoom,
    toggleFullscreen,
    totalPages,
  ]);

  // Loading shell — matches the final layout so nothing shifts on load.
  if (bookQuery.isLoading) {
    return (
      <div className="reader-shell flex h-[100dvh] w-full flex-col overflow-hidden bg-reader-bg text-reader-text">
        <div className="flex h-[68px] shrink-0 items-center gap-3 border-b border-white/[0.08] px-4">
          <div className="h-10 w-10 animate-pulse rounded-xl border border-white/[0.08] bg-reader-panel" />
          <div className="h-12 w-9 animate-pulse rounded-md bg-reader-panel" />
          <div className="min-w-0 flex-1 space-y-2">
            <div className="h-3.5 w-44 max-w-[45vw] animate-pulse rounded-full bg-reader-panel" />
            <div className="h-2.5 w-28 animate-pulse rounded-full bg-reader-panel" />
          </div>
          <div className="hidden items-center gap-2 sm:flex">
            <div className="h-10 w-24 animate-pulse rounded-xl bg-reader-panel" />
            <div className="h-10 w-36 animate-pulse rounded-xl bg-reader-panel" />
            <div className="h-10 w-10 animate-pulse rounded-xl bg-reader-panel" />
            <div className="h-10 w-10 animate-pulse rounded-xl bg-reader-panel" />
          </div>
        </div>
        <div className="flex min-h-0 flex-1 p-3 md:p-4">
          <div className="mr-3 hidden w-[230px] shrink-0 animate-pulse rounded-[22px] border border-white/[0.08] bg-reader-panel md:block md:mr-4 xl:w-[250px]" />
          <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-[22px] border border-white/[0.08] bg-reader-panel">
            <div className="min-h-0 flex-1 overflow-hidden px-6 py-10 md:px-12">
              <div className="mx-auto max-w-[70ch] space-y-5">
                <div className="h-3 w-24 animate-pulse rounded-full bg-white/[0.06]" />
                <div className="h-4 w-9/12 animate-pulse rounded-full bg-white/[0.06]" />
                <div className="h-9 w-3/4 animate-pulse rounded-lg bg-white/[0.06]" />
                <div className="space-y-3 pt-3">
                  {[100, 96, 88, 100, 72, 94, 84, 60].map((width, index) => (
                    <div
                      key={index}
                      className="h-4 animate-pulse rounded-full bg-white/[0.06]"
                      style={{ width: `${width}%` }}
                    />
                  ))}
                </div>
              </div>
            </div>
            <div className="h-14 shrink-0 border-t border-white/[0.08]" />
          </div>
          <div className="ml-3 hidden w-[320px] shrink-0 animate-pulse rounded-[22px] border border-white/[0.08] bg-reader-panel md:block md:ml-4 xl:w-[360px]" />
        </div>
      </div>
    );
  }

  // Error shell.
  if (bookQuery.error || !bookQuery.data) {
    return (
      <div className="reader-shell grid h-[100dvh] w-full place-items-center overflow-hidden bg-reader-bg p-4 text-reader-text">
        <div className="w-full max-w-md rounded-[24px] border border-white/[0.08] bg-reader-panel p-8 text-center shadow-reader-card">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-reader-accent/25 bg-reader-accent/10 text-reader-accent">
            <BookOpen className="h-6 w-6" aria-hidden="true" />
          </span>
          <h1 className="mt-5 font-reader-serif text-3xl leading-tight text-reader-text">
            Could not open this book
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-reader-muted">
            {bookQuery.error instanceof Error
              ? bookQuery.error.message
              : "The book may have been deleted."}
          </p>
          <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
            <Link
              href="/library"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-reader-accent px-5 text-sm font-semibold text-white transition-colors hover:bg-reader-accent-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-reader-accent focus-visible:ring-offset-2 focus-visible:ring-offset-reader-panel"
            >
              Back to library
            </Link>
            <button
              type="button"
              onClick={() => void bookQuery.refetch()}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-white/[0.08] bg-reader-panel-2 px-5 text-sm font-semibold text-reader-text transition-colors hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-reader-accent"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  const book = bookQuery.data;
  const bookMeta = book as typeof book & { author?: string; cover_url?: string | null };
  const displayTitle = titleForDisplay(book.title);
  const inFullscreen = isFullscreen || cssFallback;
  const languageLabel = book.language === "hi" ? "हिंदी" : "English";
  const currentPositionLabel = outline?.chaptered
    ? outlineTitle ?? headingInfo.heading ?? `Page ${page}`
    : page === 1
      ? "Opening pages"
      : headingInfo.heading ?? `Page ${page}`;
  const authorOrLanguage = bookMeta.author?.trim() || languageLabel;
  const subtitle = `${authorOrLanguage} · ${currentPositionLabel}`;
  const fontIncreaseDisabled = fontSize >= MAX_FONT_SIZE;
  const fontDecreaseDisabled = fontSize <= MIN_FONT_SIZE;
  const reextractError = reextractMutation.isError
    ? reextractMutation.error instanceof Error
      ? reextractMutation.error.message
      : "Could not re-extract the text."
    : null;

  return (
    <div
      ref={shellRef}
      className={cn(
        "reader-shell flex h-[100dvh] w-full flex-col overflow-hidden bg-reader-bg text-reader-text",
        cssFallback && "fixed inset-0 z-[60]"
      )}
    >
      <ReaderTopBar
        title={displayTitle}
        subtitle={subtitle}
        coverUrl={bookMeta.cover_url ?? null}
        isPdfBook={isPdfBook}
        mode={displayMode}
        onModeChange={changeMode}
        showPdfZoom={showOriginal}
        zoomMode={zoomMode}
        zoomPercent={zoomPercent}
        zoomInDisabled={zoomInDisabled}
        zoomOutDisabled={zoomOutDisabled}
        onZoomIn={zoomIn}
        onZoomOut={zoomOut}
        onResetZoom={resetZoom}
        onFitWidth={fitWidth}
        onFitPage={fitPage}
        fontSize={fontSize}
        fontIncreaseDisabled={fontIncreaseDisabled}
        fontDecreaseDisabled={fontDecreaseDisabled}
        onFontIncrease={increaseFont}
        onFontDecrease={decreaseFont}
        onFontReset={resetFont}
        tocOpen={isMobile ? mobileTocOpen : tocOpen}
        onToggleToc={handleToggleToc}
        translatorOpen={isMobile ? sheetOpen : sidebarOpen}
        onToggleTranslator={handleToggleTranslator}
        settingsOpen={settingsOpen}
        onToggleSettings={handleToggleSettings}
        isFullscreen={inFullscreen}
        onToggleFullscreen={handleFullscreen}
        bookmarked={bookmarked}
        onToggleBookmark={handleToggleBookmark}
        overflowOpen={overflowOpen}
        onOverflowOpenChange={setOverflowOpen}
        onOpenSettingsFromMenu={handleOpenSettingsFromMenu}
      />

      <div className="flex min-h-0 flex-1 p-3 md:p-4">
        <aside
          ref={tocAsideRef}
          aria-label="Contents"
          aria-hidden={!tocOpen}
          className={cn(
            "hidden h-full min-h-0 shrink-0 overflow-hidden transition-[width,margin,opacity] duration-200 ease-out md:block",
            tocOpen ? "mr-3 w-[230px] opacity-100 md:mr-4 xl:w-[250px]" : "mr-0 w-0 opacity-0"
          )}
        >
          <div
            className={cn(
              "h-full w-[230px] transition-opacity duration-200 xl:w-[250px]",
              tocOpen ? "opacity-100" : "pointer-events-none opacity-0"
            )}
          >
            <ReaderToc
              bookTitle={displayTitle}
              items={tocItems}
              chaptered={tocChaptered}
              pageCount={basePageCount}
              activePage={page}
              visited={visited}
              loading={outlineQuery.isLoading}
              onSelect={handleTocSelect}
            />
          </div>
        </aside>

        <BookCanvas
          bookId={bookId}
          fileUrl={bookFileUrl(bookId)}
          language={book.language}
          bookTitle={displayTitle}
          chapterTitle={chapterTitle}
          paragraphs={paragraphs}
          showOriginal={showOriginal}
          fallbackToOriginal={fallbackToOriginal}
          page={page}
          totalPages={totalPages}
          pageLoading={pageQuery.isLoading}
          pageError={pageQuery.error}
          onRetryPage={handleRetryPage}
          fontSize={fontSize}
          lineHeight={lineHeight}
          fontFamily={fontFamily}
          theme={theme}
          viewportRef={scrollRef}
          onViewportClick={handleViewportClick}
          onTouchStart={onViewportTouchStart}
          onTouchMove={onViewportTouchMove}
          onTouchEnd={onViewportTouchEnd}
          pdfZoomMode={zoomMode}
          pdfZoomScale={zoomScale}
          onPdfLoadSuccess={handlePdfLoadSuccess}
          onPdfEffectiveScaleChange={setFitPageRatio}
          onPrev={goPrev}
          onNext={goNext}
          onGoToPage={goToPage}
        />

        <aside
          ref={sidebarAsideRef}
          aria-label="Translator"
          aria-hidden={!sidebarOpen}
          className={cn(
            "hidden h-full min-h-0 shrink-0 overflow-hidden transition-[width,margin,opacity] duration-200 ease-out md:block",
            sidebarOpen
              ? "ml-3 w-[320px] opacity-100 md:ml-4 xl:w-[360px]"
              : "ml-0 w-0 opacity-0"
          )}
        >
          <div
            className={cn(
              "h-full w-[320px] transition-opacity duration-200 xl:w-[360px]",
              sidebarOpen ? "opacity-100" : "pointer-events-none opacity-0"
            )}
          >
            <SidebarContent
              bookId={bookId}
              bookLanguage={book.language}
              selection={selection}
              variant="sidebar"
              onClose={() => updateSidebarOpen(false)}
            />
          </div>
        </aside>
      </div>

      {/* Mobile contents slide-over */}
      {mobileTocOpen ? (
        <div
          className="fixed inset-0 z-[55] md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Contents"
        >
          <button
            type="button"
            tabIndex={-1}
            aria-hidden="true"
            onClick={() => setMobileTocOpen(false)}
            className="absolute inset-0 h-full w-full cursor-default bg-black/60 backdrop-blur-[2px]"
          />
          <div className="absolute inset-y-0 left-0 w-[84vw] max-w-[320px] animate-sheet-left p-2">
            <ReaderToc
              bookTitle={displayTitle}
              items={tocItems}
              chaptered={tocChaptered}
              pageCount={basePageCount}
              activePage={page}
              visited={visited}
              loading={outlineQuery.isLoading}
              onSelect={handleTocSelect}
              onClose={() => setMobileTocOpen(false)}
              className="h-full shadow-reader-card"
            />
          </div>
        </div>
      ) : null}

      {/* Mobile translator bottom sheet */}
      {sheetOpen ? (
        <div
          className="fixed inset-0 z-50 md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Translator"
        >
          <button
            type="button"
            tabIndex={-1}
            aria-hidden="true"
            onClick={closeSheet}
            className="absolute inset-0 h-full w-full cursor-default bg-black/55 backdrop-blur-[2px]"
          />
          <div
            className="absolute inset-x-0 bottom-0 flex max-h-[60dvh] animate-sheet-up flex-col overflow-hidden rounded-t-3xl border-t border-white/[0.08] bg-reader-panel shadow-reader-card"
            style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
          >
            <div className="flex shrink-0 justify-center pb-0.5 pt-2" aria-hidden="true">
              <span className="h-1.5 w-10 rounded-full bg-white/15" />
            </div>
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
              <SidebarContent
                bookId={bookId}
                bookLanguage={book.language}
                selection={selection}
                variant="sheet"
                onClose={closeSheet}
              />
            </div>
          </div>
        </div>
      ) : null}

      {settingsOpen ? (
        <ReadingSettingsPanel
          theme={theme}
          onThemeChange={changeTheme}
          fontFamily={fontFamily}
          onFontFamilyChange={changeFontFamily}
          fontSize={fontSize}
          onFontSizeChange={changeFontSize}
          lineHeight={lineHeight}
          onLineHeightChange={changeLineHeight}
          isPdfBook={isPdfBook}
          reextractPending={reextractMutation.isPending}
          reextractSuccess={reextractMutation.isSuccess}
          reextractError={reextractError}
          onReextract={() => reextractMutation.mutate()}
          onClose={() => setSettingsOpen(false)}
        />
      ) : null}
    </div>
  );
}
