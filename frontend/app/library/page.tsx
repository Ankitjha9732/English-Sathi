"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Book, deleteBook, listBooks, uploadBook } from "@/lib/api";
import { cn, formatDate } from "@/lib/utils";
import PageShell from "@/components/PageShell";
import { ArrowRightIcon, BookOpenIcon, TrashIcon, UploadIcon } from "@/components/Icons";

function CoverMark({ title, language }: { title: string; language: string }) {
  const isHindi = language === "hi";
  const letter = (title.trim()[0] ?? "B").toUpperCase();
  return (
    <div
      className={cn(
        "relative flex h-28 items-end justify-between overflow-hidden rounded-[14px] p-4",
        isHindi ? "bg-accent-soft" : "border border-line bg-surface-2"
      )}
      aria-hidden="true"
    >
      <span
        className={cn(
          "display text-5xl leading-none",
          isHindi ? "font-hindi text-[#B93A0E]" : "text-ink"
        )}
      >
        {isHindi ? "अ" : letter}
      </span>
      <span className="label relative">{isHindi ? "हिंदी" : "English"}</span>
      <span className="absolute -right-6 -top-8 h-24 w-24 rounded-full border border-accent/20" />
    </div>
  );
}

export default function LibraryPage() {
  const queryClient = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const booksQuery = useQuery({ queryKey: ["books"], queryFn: listBooks });

  const uploadMutation = useMutation({
    mutationFn: uploadBook,
    onSuccess: () => {
      setUploadError(null);
      queryClient.invalidateQueries({ queryKey: ["books"] });
    },
    onError: (error) => {
      setUploadError(error instanceof Error ? error.message : "Upload failed");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteBook,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["books"] });
      queryClient.invalidateQueries({ queryKey: ["vocabulary"] });
    },
  });

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    setUploadError(null);
    uploadMutation.mutate(file);
    if (inputRef.current) inputRef.current.value = "";
  };

  const openPicker = () => inputRef.current?.click();

  const confirmDelete = (book: Book) => {
    if (
      window.confirm(`Delete "${book.title}"? Its pages will be removed. Saved vocabulary stays.`)
    ) {
      deleteMutation.mutate(book.id);
    }
  };

  const books = booksQuery.data ?? [];

  return (
    <PageShell>
      <div className="canvas">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-xl">
            <div className="flex items-center gap-2">
              <p className="label">Your shelf</p>
              {books.length > 0 && (
                <span className="chip !py-0.5 !text-[10px]">
                  {books.length} {books.length === 1 ? "book" : "books"}
                </span>
              )}
            </div>
            <h1 className="display mt-2 text-[clamp(2.2rem,5vw,3.25rem)] text-ink">My Library</h1>
            <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">
              Upload English or Hindi books, read them, and translate any word or sentence as you
              go.
            </p>
          </div>

          <div className="shrink-0">
            <input
              ref={inputRef}
              type="file"
              accept=".txt,.pdf,text/plain,application/pdf"
              className="hidden"
              onChange={(event) => handleFile(event.target.files?.[0])}
            />
            <button
              type="button"
              className="pill pill-primary"
              disabled={uploadMutation.isPending}
              onClick={openPicker}
            >
              <UploadIcon className="h-4 w-4" />
              {uploadMutation.isPending ? "Uploading…" : "Upload book"}
            </button>
            <p className="mt-2 text-right text-[11px] text-muted">.txt or .pdf · max 100 MB</p>
          </div>
        </div>

        {uploadError && (
          <div
            className="mt-5 rounded-2xl border border-danger/25 bg-danger/5 px-4 py-3 text-sm text-[#B91C1C]"
            role="alert"
          >
            {uploadError}
          </div>
        )}

        <div className="mt-8">
          {booksQuery.isLoading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-label="Loading books">
              {[0, 1, 2].map((item) => (
                <div key={item} className="rounded-2xl border border-line bg-surface p-4">
                  <div className="h-28 animate-pulse rounded-[14px] bg-surface-2" />
                  <div className="mt-4 h-4 w-2/3 animate-pulse rounded-full bg-surface-2" />
                  <div className="mt-2 h-3 w-1/3 animate-pulse rounded-full bg-surface-2" />
                  <div className="mt-5 h-9 w-full animate-pulse rounded-full bg-surface-2" />
                </div>
              ))}
            </div>
          ) : booksQuery.error ? (
            <div
              className="rounded-2xl border border-danger/25 bg-danger/5 p-5 text-sm text-[#B91C1C]"
              role="alert"
            >
              <p>
                {booksQuery.error instanceof Error
                  ? booksQuery.error.message
                  : "Could not load your library."}
              </p>
              <button
                type="button"
                className="pill pill-outline mt-3 !py-1.5 text-xs !text-ink"
                onClick={() => booksQuery.refetch()}
              >
                Try again
              </button>
            </div>
          ) : books.length === 0 ? (
            <div className="flex flex-col items-center rounded-[24px] border border-dashed border-line bg-surface-2/70 px-6 py-16 text-center">
              <span className="grid h-16 w-16 place-items-center rounded-2xl bg-accent-soft text-[#B93A0E]">
                <BookOpenIcon className="h-7 w-7" />
              </span>
              <h2 className="display mt-5 text-3xl text-ink">Your library is empty</h2>
              <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted">
                Upload a .txt or .pdf book to start reading with instant translation and save new
                words as you go.
              </p>
              <button type="button" className="pill pill-primary mt-6" onClick={openPicker}>
                <UploadIcon className="h-4 w-4" />
                Upload your first book
              </button>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {books.map((book) => (
                <article
                  key={book.id}
                  className="card flex flex-col p-4 transition-all duration-300 hover:-translate-y-1 hover:border-ink/15 hover:shadow-soft"
                >
                  <CoverMark title={book.title} language={book.language} />

                  <div className="mt-4 flex items-start justify-between gap-2">
                    <h2 className="line-clamp-2 font-serif text-[19px] font-medium leading-snug tracking-tight text-ink">
                      {book.title}
                    </h2>
                    <span
                      className="chip shrink-0 !py-0.5 !text-[10px]"
                      title={book.language === "hi" ? "Hindi" : "English"}
                    >
                      {book.language === "hi" ? "HI" : "EN"}
                    </span>
                  </div>

                  <p className="mt-1.5 flex-1 text-xs text-muted">
                    {book.page_count} {book.page_count === 1 ? "page" : "pages"} · Added{" "}
                    {formatDate(book.created_at)}
                  </p>

                  <div className="mt-4 flex items-center gap-2">
                    <Link href={`/reader/${book.id}`} className="pill pill-primary flex-1 !py-2">
                      Read
                      <ArrowRightIcon className="h-4 w-4" />
                    </Link>
                    <button
                      type="button"
                      className="grid h-9 w-9 place-items-center rounded-full border border-line bg-white text-muted transition-colors hover:border-danger/30 hover:bg-danger/5 hover:text-[#B91C1C] disabled:cursor-not-allowed disabled:opacity-40"
                      disabled={
                        deleteMutation.isPending && deleteMutation.variables === book.id
                      }
                      onClick={() => confirmDelete(book)}
                      aria-label={`Delete ${book.title}`}
                      title="Delete book"
                    >
                      <TrashIcon className="h-4 w-4" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </PageShell>
  );
}
