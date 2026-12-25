import Link from "next/link";
import { cn } from "@/lib/utils";

interface LogoProps {
  href?: string;
  className?: string;
  compact?: boolean;
}

export default function Logo({ href = "/", className, compact = false }: LogoProps) {
  return (
    <Link
      href={href}
      aria-label="English Sathi — home"
      className={cn("group inline-flex shrink-0 items-center gap-2.5", className)}
    >
      <span className="relative grid h-9 w-9 shrink-0 place-items-center rounded-[12px] bg-ink text-white transition-transform duration-300 group-hover:-rotate-3">
        <span className="font-serif text-[18px] leading-none">A</span>
        <span className="absolute -right-1 -top-1 grid h-[18px] w-[18px] place-items-center rounded-full border-2 border-surface bg-accent font-hindi text-[9px] font-semibold leading-none text-white">
          अ
        </span>
      </span>
      {!compact && (
        <span className="whitespace-nowrap text-[15px] font-semibold tracking-tight text-ink">
          English Sathi
        </span>
      )}
    </Link>
  );
}
