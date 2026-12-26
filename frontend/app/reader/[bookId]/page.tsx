"use client";

import { useParams } from "next/navigation";
import Link from "next/link";
import { BookOpen } from "lucide-react";
import Reader from "@/components/Reader";

export default function ReaderPage() {
  const params = useParams<{ bookId: string }>();
  const bookId = Number(params.bookId);

  if (!Number.isFinite(bookId) || bookId <= 0) {
    return (
      <div className="reader-shell grid h-[100dvh] w-full place-items-center overflow-hidden bg-reader-bg p-4 text-reader-text">
        <div className="w-full max-w-md rounded-[24px] border border-white/[0.08] bg-reader-panel p-8 text-center shadow-reader-card">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-reader-accent/25 bg-reader-accent/10 text-reader-accent">
            <BookOpen className="h-6 w-6" aria-hidden="true" />
          </span>
          <h1 className="mt-5 font-reader-serif text-3xl leading-tight text-reader-text">
            Invalid book
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-reader-muted">
            The book link looks wrong. Please open it from your library.
          </p>
          <Link
            href="/library"
            className="mt-6 inline-flex h-11 items-center justify-center rounded-xl bg-reader-accent px-5 text-sm font-semibold text-white transition-colors hover:bg-reader-accent-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-reader-accent focus-visible:ring-offset-2 focus-visible:ring-offset-reader-panel"
          >
            Back to library
          </Link>
        </div>
      </div>
    );
  }

  return <Reader bookId={bookId} />;
}
