"use client";

import { RefObject, useEffect, useRef, useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import "react-pdf/dist/Page/TextLayer.css";

pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

export type PdfZoomMode = "fit-width" | "fit-page" | "custom";

interface PdfPageViewProps {
  fileUrl: string;
  pageNumber: number;
  zoomMode: PdfZoomMode;
  zoomScale: number;
  viewportRef: RefObject<HTMLDivElement>;
  onDocumentLoadSuccess: (numPages: number) => void;
  onEffectiveScaleChange?: (scale: number) => void;
}

interface Size {
  width: number;
  height: number;
}

const MEASURE_DEBOUNCE_MS = 120;
const PAGE_BORDER = 2;
const LETTER_ASPECT = 8.5 / 11;
const FALLBACK_SKELETON_WIDTH = "min(680px, calc(100vw - 64px))";

function PdfSkeleton({
  width,
  aspectRatio = LETTER_ASPECT,
}: {
  width: number;
  aspectRatio?: number;
}) {
  return (
    <div
      className="mx-auto block animate-pulse rounded-[6px] border border-line bg-surface-2"
      style={{
        width: width > 0 ? width : FALLBACK_SKELETON_WIDTH,
        aspectRatio,
      }}
      aria-label="Loading PDF page"
      role="status"
    />
  );
}

function PdfError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div
      className="mx-auto flex w-full max-w-md flex-col items-center rounded-2xl border border-danger/25 bg-danger/5 p-6 text-center"
      role="alert"
    >
      <p className="text-sm font-semibold text-ink">Could not load this PDF</p>
      <p className="mt-1.5 break-words text-sm leading-relaxed text-muted">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="pill pill-outline mt-4 !py-1.5 text-xs !text-ink"
      >
        Try again
      </button>
    </div>
  );
}

export default function PdfPageView({
  fileUrl,
  pageNumber,
  zoomMode,
  zoomScale,
  viewportRef,
  onDocumentLoadSuccess,
  onEffectiveScaleChange,
}: PdfPageViewProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [viewport, setViewport] = useState<Size>({ width: 0, height: 0 });
  const [pageSize, setPageSize] = useState<Size | null>(null);
  const [docReady, setDocReady] = useState(false);
  const [renderedKey, setRenderedKey] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Track the visible book panel (scroll viewport minus the page gutters).
  useEffect(() => {
    const root = rootRef.current;
    const viewportNode = viewportRef.current;
    if (!root || !viewportNode) return;

    let timer: ReturnType<typeof setTimeout> | null = null;

    const measure = () => {
      timer = null;
      const gutterNode = root.parentElement;
      const gutter = gutterNode ? window.getComputedStyle(gutterNode) : null;
      const padX = gutter
        ? (parseFloat(gutter.paddingLeft) || 0) + (parseFloat(gutter.paddingRight) || 0)
        : 0;
      const padY = gutter
        ? (parseFloat(gutter.paddingTop) || 0) + (parseFloat(gutter.paddingBottom) || 0)
        : 0;
      const width = Math.max(0, Math.floor(viewportNode.clientWidth - padX));
      const height = Math.max(0, Math.floor(viewportNode.clientHeight - padY));
      if (width === 0) return;
      setViewport((current) =>
        current.width === width && current.height === height ? current : { width, height }
      );
    };

    const schedule = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(measure, MEASURE_DEBOUNCE_MS);
    };

    measure();

    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", schedule);
      return () => {
        if (timer) clearTimeout(timer);
        window.removeEventListener("resize", schedule);
      };
    }

    const observer = new ResizeObserver(schedule);
    observer.observe(viewportNode);
    return () => {
      if (timer) clearTimeout(timer);
      observer.disconnect();
    };
  }, [viewportRef]);

  // Reset load state when the book changes.
  useEffect(() => {
    setAttempt(0);
    setLoadError(null);
    setDocReady(false);
    setPageSize(null);
    setRenderedKey(null);
  }, [fileUrl]);

  const availableWidth = Math.max(0, viewport.width - PAGE_BORDER);
  const availableHeight = Math.max(0, viewport.height - PAGE_BORDER);
  const fitWidthScale = pageSize && availableWidth > 0 ? availableWidth / pageSize.width : 0;
  const fitPageScale =
    pageSize && availableWidth > 0 && availableHeight > 0
      ? Math.min(availableWidth / pageSize.width, availableHeight / pageSize.height)
      : 0;

  let effectiveScale = 1;
  let renderWidth = availableWidth;

  if (availableWidth > 0) {
    if (zoomMode === "fit-page" && fitWidthScale > 0 && fitPageScale > 0) {
      effectiveScale = fitPageScale / fitWidthScale;
      renderWidth = pageSize!.width * fitPageScale;
    } else if (zoomMode === "custom") {
      effectiveScale = zoomScale;
      renderWidth = availableWidth * zoomScale;
    }
  }

  renderWidth = Math.floor(renderWidth);
  const pageAspect = pageSize ? pageSize.height / pageSize.width : LETTER_ASPECT;
  const pageKey = `${pageNumber}:${renderWidth}`;
  const showSkeleton = docReady && renderWidth > 0 && renderedKey !== pageKey;

  useEffect(() => {
    onEffectiveScaleChange?.(effectiveScale);
  }, [effectiveScale, onEffectiveScaleChange]);

  const retry = () => {
    setLoadError(null);
    setDocReady(false);
    setRenderedKey(null);
    setAttempt((value) => value + 1);
  };

  const source = attempt === 0 ? fileUrl : `${fileUrl}?retry=${attempt}`;

  return (
    <div ref={rootRef} className="relative min-w-0 shrink-0">
      {renderWidth > 0 ? (
        <Document
          key={attempt}
          file={source}
          onLoadSuccess={({ numPages }) => {
            setDocReady(true);
            onDocumentLoadSuccess(numPages);
          }}
          onLoadError={(error) => {
            setDocReady(false);
            setLoadError(
              error instanceof Error && error.message
                ? error.message
                : "The PDF file could not be read."
            );
          }}
          loading={<PdfSkeleton width={renderWidth} aspectRatio={pageAspect} />}
          error={
            <PdfError
              message={loadError ?? "The PDF file could not be loaded."}
              onRetry={retry}
            />
          }
          className="flex flex-col items-center"
        >
          <Page
            key={pageKey}
            pageNumber={pageNumber}
            width={renderWidth}
            onLoadSuccess={(loadedPage) => {
              const { width, height } = loadedPage.getViewport({ scale: 1 });
              setPageSize((current) =>
                current &&
                Math.abs(current.width - width) < 0.5 &&
                Math.abs(current.height - height) < 0.5
                  ? current
                  : { width, height }
              );
            }}
            onLoadError={() => setRenderedKey(pageKey)}
            onRenderSuccess={() => setRenderedKey(pageKey)}
            onRenderError={() => setRenderedKey(pageKey)}
            renderTextLayer
            renderAnnotationLayer={false}
            canvasBackground="#ffffff"
            loading={<PdfSkeleton width={renderWidth} aspectRatio={pageAspect} />}
            error={
              <PdfError message="This page could not be rendered." onRetry={retry} />
            }
            className="overflow-hidden rounded-[6px] border border-line shadow-sm"
          />
        </Document>
      ) : (
        <PdfSkeleton width={0} />
      )}
      {showSkeleton ? (
        <div className="pointer-events-none absolute inset-0 z-10" aria-hidden="true">
          <div className="h-full w-full animate-pulse rounded-[6px] border border-line bg-surface-2" />
        </div>
      ) : null}
    </div>
  );
}
