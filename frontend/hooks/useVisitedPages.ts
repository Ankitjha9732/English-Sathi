"use client";

import { useCallback, useEffect, useState } from "react";
import { VISITED_KEY_PREFIX } from "@/lib/reader";

interface VisitedState {
  bookId: number;
  pages: Set<number>;
  loaded: boolean;
}

function readVisited(bookId: number): Set<number> {
  try {
    const raw = window.localStorage.getItem(`${VISITED_KEY_PREFIX}${bookId}`);
    if (!raw) return new Set();
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(
      parsed.filter(
        (value): value is number => typeof value === "number" && Number.isFinite(value) && value >= 1
      )
    );
  } catch {
    return new Set();
  }
}

export function useVisitedPages(bookId: number) {
  const [state, setState] = useState<VisitedState>(() => ({
    bookId,
    pages: new Set<number>(),
    loaded: false,
  }));

  useEffect(() => {
    setState({ bookId, pages: readVisited(bookId), loaded: true });
  }, [bookId]);

  useEffect(() => {
    if (!state.loaded || state.bookId !== bookId) return;
    try {
      const sorted = Array.from(state.pages).sort((a, b) => a - b);
      window.localStorage.setItem(`${VISITED_KEY_PREFIX}${bookId}`, JSON.stringify(sorted));
    } catch {
      // localStorage unavailable — progress still works for this session.
    }
  }, [bookId, state]);

  const markVisited = useCallback(
    (page: number) => {
      if (!Number.isFinite(page) || page < 1) return;
      setState((current) => {
        if (current.bookId !== bookId) return current;
        if (current.pages.has(page)) return current;
        const pages = new Set(current.pages);
        pages.add(page);
        return { ...current, pages };
      });
    },
    [bookId]
  );

  const visited = state.bookId === bookId ? state.pages : new Set<number>();
  return { visited, markVisited, loaded: state.loaded && state.bookId === bookId };
}
