"use client";

import { useEffect, useRef } from "react";
import { useInView, useMotionValue, useReducedMotion, useSpring } from "framer-motion";

interface CountUpProps {
  to: number;
  from?: number;
  direction?: "up" | "down";
  delay?: number;
  duration?: number;
  className?: string;
  startWhen?: boolean;
  separator?: string;
  decimals?: number;
  onStart?: () => void;
  onEnd?: () => void;
}

function formatNumber(value: number, decimals: number, separator: string): string {
  const fixed = Math.abs(value).toFixed(decimals);
  const [intPart, decPart] = fixed.split(".");
  const grouped = separator ? intPart.replace(/\B(?=(\d{3})+(?!\d))/g, separator) : intPart;
  const signed = value < 0 ? `-${grouped}` : grouped;
  return decPart ? `${signed}.${decPart}` : signed;
}

export default function CountUp({
  to,
  from = 0,
  direction = "up",
  delay = 0,
  duration = 2,
  className = "",
  startWhen = true,
  separator = "",
  decimals = 0,
  onStart,
  onEnd,
}: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();
  const motionValue = useMotionValue(direction === "down" ? to : from);
  const safeDuration = Math.max(duration, 0.1);
  const damping = 20 + 40 * (1 / safeDuration);
  const stiffness = 100 * (1 / safeDuration);
  const springValue = useSpring(motionValue, { damping, stiffness });
  const inView = useInView(ref, { once: true, margin: "0px" });

  useEffect(() => {
    if (!inView || !startWhen) return;
    if (reduced) {
      if (ref.current) ref.current.textContent = formatNumber(to, decimals, separator);
      onEnd?.();
      return;
    }
    onStart?.();
    const target = direction === "down" ? from : to;
    const startId = window.setTimeout(() => motionValue.set(target), delay * 1000);
    const endId = window.setTimeout(() => onEnd?.(), (delay + duration) * 1000);
    return () => {
      window.clearTimeout(startId);
      window.clearTimeout(endId);
    };
  }, [
    inView,
    startWhen,
    reduced,
    direction,
    from,
    to,
    delay,
    duration,
    decimals,
    separator,
    motionValue,
    onStart,
    onEnd,
  ]);

  useEffect(() => {
    if (reduced) return;
    const unsubscribe = springValue.on("change", (latest) => {
      if (ref.current) {
        ref.current.textContent = formatNumber(latest, decimals, separator);
      }
    });
    return () => unsubscribe();
  }, [springValue, reduced, decimals, separator]);

  const initialValue = direction === "down" ? to : from;

  return (
    <span ref={ref} className={className}>
      {formatNumber(initialValue, decimals, separator)}
    </span>
  );
}
