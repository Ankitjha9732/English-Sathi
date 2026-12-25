"use client";

import { useParams } from "next/navigation";
import Link from "next/link";
import Reader from "@/components/Reader";
import { BookOpenIcon } from "@/components/Icons";

export default function ReaderPage() {
  const params = useParams<{ bookId: string }>();
  const bookId = Number(params.bookId);

  if (!Number.isFinite(bookId) || bookId <= 0) {
    return (
      <div className="grid h-[100dvh] w-full place-items-center overflow-hidden bg-bg p-4">
        <div className="canvas w-full max-w-sm text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-accent-soft text-accent">
            <BookOpenIcon className="h-6 w-6" />
          </span>
          <h1 className="display mt-4 text-3xl text-ink">Invalid book</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            The book link looks wrong. Please open it from your library.
          </p>
          <Link href="/library" className="pill pill-primary mt-5">
            Back to library
          </Link>
        </div>
      </div>
    );
  }

  return <Reader bookId={bookId} />;
}
