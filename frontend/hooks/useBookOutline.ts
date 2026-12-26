"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getPage } from "@/lib/api";
import { buildBookOutline } from "@/lib/bookOutline";
import type { BookOutlineData } from "@/lib/bookOutline";

const OUTLINE_CONCURRENCY = 6;

export function useBookOutline(bookId: number, pageCount: number, enabled = true) {
  const queryClient = useQueryClient();
  const totalPages = Math.max(0, Math.floor(pageCount));

  const query = useQuery<BookOutlineData>({
    queryKey: ["book-outline", bookId, totalPages],
    enabled: enabled && totalPages > 0,
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    retry: false,
    queryFn: async ({ signal }) => {
      const pages = new Array<string>(totalPages).fill("");
      let cursor = 0;

      const worker = async () => {
        while (!signal.aborted) {
          const index = cursor;
          cursor += 1;
          if (index >= totalPages) return;
          try {
            const page = await queryClient.fetchQuery({
              queryKey: ["page", bookId, index + 1],
              queryFn: () => getPage(bookId, index + 1),
              staleTime: Infinity,
              gcTime: 30 * 60 * 1000,
              retry: false,
            });
            pages[index] = page.content ?? "";
          } catch {
            pages[index] = "";
          }
        }
      };

      const workers = Array.from(
        { length: Math.min(OUTLINE_CONCURRENCY, totalPages) },
        () => worker()
      );
      await Promise.all(workers);
      return buildBookOutline(pages);
    },
  });

  const outline = query.data && query.data.pageCount === totalPages ? query.data : null;

  return {
    outline,
    isLoading: query.isLoading && enabled && totalPages > 0,
  };
}
