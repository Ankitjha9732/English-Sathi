"use client";

import { CSSProperties, ReactNode, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface MarqueeProps {
  children: ReactNode;
  speed?: number;
  direction?: "left" | "right";
  pauseOnHover?: boolean;
  gap?: number;
  fade?: boolean;
  className?: string;
  style?: CSSProperties;
}

export default function Marquee({
  children,
  speed = 40,
  direction = "left",
  pauseOnHover = true,
  gap = 16,
  fade = true,
  className = "",
  style,
}: MarqueeProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [duration, setDuration] = useState(24);

  useEffect(() => {
    const node = trackRef.current;
    if (!node) return;
    const update = () => {
      const width = node.scrollWidth;
      if (width > 0) setDuration(Math.max(8, width / Math.max(speed, 1)));
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, [children, speed]);

  return (
    <div
      className={cn("relative w-full overflow-hidden", pauseOnHover && "marquee-pause", className)}
      style={{
        ...(fade
          ? {
              maskImage:
                "linear-gradient(to right, transparent, black 10%, black 90%, transparent)",
              WebkitMaskImage:
                "linear-gradient(to right, transparent, black 10%, black 90%, transparent)",
            }
          : {}),
        ...style,
      }}
    >
      <div
        className="marquee-track flex w-max"
        data-direction={direction}
        style={{ "--marquee-duration": `${duration}s` } as CSSProperties}
      >
        <div
          ref={trackRef}
          className="flex shrink-0 items-center"
          style={{ gap, paddingRight: gap }}
        >
          {children}
        </div>
        <div
          aria-hidden="true"
          className="flex shrink-0 items-center"
          style={{ gap, paddingRight: gap }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
