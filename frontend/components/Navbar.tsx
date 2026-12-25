"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getDaily } from "@/lib/api";
import { cn } from "@/lib/utils";
import Logo from "@/components/Logo";
import { FlameIcon, MenuIcon, XIcon } from "@/components/Icons";

const LINKS = [
  { href: "/library", label: "Library" },
  { href: "/vocabulary", label: "Vocabulary" },
  { href: "/learn", label: "Learn" },
];

export default function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const dailyQuery = useQuery({
    queryKey: ["daily"],
    queryFn: getDaily,
    retry: false,
    staleTime: 60_000,
  });
  const streak = dailyQuery.data?.streak_days ?? 0;

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    <header className="mx-auto w-full max-w-[1200px] px-4 pt-4 md:pt-6">
      <div className="relative flex h-16 items-center justify-between gap-3 rounded-[24px] border border-line bg-surface px-4 shadow-sm md:rounded-full md:px-6">
        <Logo href="/" />

        <nav
          className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-1 md:flex"
          aria-label="Primary"
        >
          {LINKS.map((link) => {
            const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "rounded-full px-3.5 py-2 text-sm transition-colors",
                  active
                    ? "bg-surface-2 font-medium text-ink"
                    : "text-muted hover:bg-surface-2 hover:text-ink"
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          {streak > 0 && (
            <span
              className="chip hidden border-transparent bg-accent-soft text-accent sm:inline-flex"
              title="Current daily streak"
            >
              <FlameIcon className="h-3.5 w-3.5" />
              {streak} day{streak === 1 ? "" : "s"}
            </span>
          )}
          <Link href="/library" className="pill pill-primary hidden !py-2 sm:inline-flex">
            Open Library
          </Link>
          <button
            type="button"
            className="pill pill-outline !p-2.5 md:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <XIcon className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
          </button>
        </div>

        {open && (
          <div className="absolute inset-x-0 top-[calc(100%+8px)] z-40 animate-fade-in rounded-2xl border border-line bg-surface p-2 shadow-lift md:hidden">
            {LINKS.map((link) => {
              const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className={cn(
                    "flex items-center justify-between rounded-xl px-4 py-3 text-sm transition-colors",
                    active
                      ? "bg-surface-2 font-medium text-ink"
                      : "text-muted hover:bg-surface-2 hover:text-ink"
                  )}
                >
                  {link.label}
                  {active && <span className="h-1.5 w-1.5 rounded-full bg-accent" />}
                </Link>
              );
            })}
            <Link
              href="/library"
              onClick={() => setOpen(false)}
              className="pill pill-primary mt-2 w-full"
            >
              Open Library
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}
