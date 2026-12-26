"use client";

import { Check, X } from "lucide-react";
import { isItemComplete } from "@/lib/bookOutline";
import type { OutlineItem } from "@/lib/bookOutline";
import { cn } from "@/lib/utils";

interface ReaderTocProps {
  bookTitle: string;
  items: OutlineItem[];
  chaptered: boolean;
  pageCount: number;
  activePage: number;
  visited: Set<number>;
  loading: boolean;
  onSelect: (page: number) => void;
  onClose?: () => void;
  className?: string;
}

export default function ReaderToc({
  bookTitle,
  items,
  chaptered,
  pageCount,
  activePage,
  visited,
  loading,
  onSelect,
  onClose,
  className,
}: ReaderTocProps) {
  return (
    <div
      data-reader-toc="true"
      className={cn(
        "flex h-full min-h-0 flex-col overflow-hidden rounded-[22px] border border-white/[0.08] bg-reader-panel text-reader-text",
        className
      )}
    >
      <div className="flex shrink-0 items-start justify-between gap-2 px-4 pb-2 pt-4">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-reader-accent">
            Contents
          </p>
          <p className="mt-1 truncate text-[11px] text-reader-muted" title={bookTitle}>
            {bookTitle}
          </p>
        </div>
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close contents"
            title="Close contents"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-white/[0.08] bg-reader-panel text-reader-muted transition-colors hover:bg-reader-panel-2 hover:text-reader-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-reader-accent"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      <div className="reader-scroll min-h-0 flex-1 overflow-y-auto p-2.5 pt-1">
        {loading ? (
          <div className="space-y-1.5 p-1.5" aria-label="Loading chapters">
            {[92, 74, 84, 62, 88, 70, 80, 56].map((width, index) => (
              <div
                key={index}
                className="h-9 animate-pulse rounded-xl bg-white/[0.06]"
                style={{ width: `${width}%` }}
              />
            ))}
          </div>
        ) : items.length === 0 ? (
          <p className="px-3 py-6 text-center text-[13px] text-reader-muted">
            No chapters or pages found.
          </p>
        ) : (
          <ul className="space-y-1" role="list">
            {items.map((item) => {
              const isActive = activePage >= item.page && activePage <= item.endPage;
              const complete = isItemComplete(item, visited, pageCount);
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => onSelect(item.page)}
                    aria-current={isActive ? "page" : undefined}
                    title={item.title}
                    className={cn(
                      "flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-left text-[13px] leading-snug transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-reader-accent",
                      isActive
                        ? "bg-reader-accent font-semibold text-white shadow-sm"
                        : "text-reader-text/85 hover:bg-white/[0.05] hover:text-reader-text"
                    )}
                  >
                    <span
                      className={cn(
                        "min-w-0 break-words [overflow-wrap:anywhere]",
                        item.kind === "chapter" ? "line-clamp-2" : "truncate"
                      )}
                    >
                      {item.title}
                    </span>
                    <span className="flex shrink-0 items-center gap-1.5">
                      {item.kind === "chapter" ? (
                        <span
                          className={cn(
                            "text-[10px] tabular-nums",
                            isActive ? "text-white/70" : "text-reader-muted"
                          )}
                        >
                          {item.page}
                        </span>
                      ) : null}
                      {complete ? (
                        <Check
                          className={cn(
                            "h-3.5 w-3.5",
                            isActive ? "text-white" : "text-reader-success"
                          )}
                          strokeWidth={2.5}
                          aria-label="Read"
                        />
                      ) : null}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="flex shrink-0 items-center justify-between border-t border-white/[0.08] px-4 py-2.5 text-[10px] font-medium uppercase tracking-[0.14em] text-reader-muted">
        <span>{chaptered ? `${items.length} chapters` : `${pageCount} pages`}</span>
        <span className="text-reader-accent">English Sathi</span>
      </div>
    </div>
  );
}
