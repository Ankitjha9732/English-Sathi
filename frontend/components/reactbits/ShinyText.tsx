"use client";

import { CSSProperties } from "react";
import { cn } from "@/lib/utils";

interface ShinyTextProps {
  text: string;
  disabled?: boolean;
  speed?: number;
  className?: string;
}

export default function ShinyText({
  text,
  disabled = false,
  speed = 4,
  className = "",
}: ShinyTextProps) {
  if (disabled) {
    return <span className={className}>{text}</span>;
  }

  return (
    <span
      className={cn("shiny-text inline-block bg-clip-text", className)}
      style={{ animationDuration: `${speed}s` } as CSSProperties}
    >
      {text}
    </span>
  );
}
