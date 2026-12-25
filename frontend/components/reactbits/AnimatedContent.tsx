"use client";

import { motion, useInView, useReducedMotion } from "framer-motion";
import { ReactNode, useRef } from "react";

interface AnimatedContentProps {
  children: ReactNode;
  distance?: number;
  direction?: "vertical" | "horizontal";
  reverse?: boolean;
  duration?: number;
  initialOpacity?: number;
  animateOpacity?: boolean;
  scale?: number;
  threshold?: number;
  delay?: number;
  className?: string;
}

export default function AnimatedContent({
  children,
  distance = 24,
  direction = "vertical",
  reverse = false,
  duration = 0.6,
  initialOpacity = 0,
  animateOpacity = true,
  scale = 1,
  threshold = 0.1,
  delay = 0,
  className = "",
}: AnimatedContentProps) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: threshold });
  const reduced = useReducedMotion();

  const axis = direction === "horizontal" ? "x" : "y";
  const offset = reverse ? -distance : distance;
  const initial = {
    [axis]: offset,
    scale,
    opacity: animateOpacity ? initialOpacity : 1,
  };

  return (
    <motion.div
      ref={ref}
      className={className}
      initial={initial}
      animate={
        inView
          ? { [axis]: 0, scale: 1, opacity: 1 }
          : initial
      }
      transition={{
        duration: reduced ? 0 : duration,
        delay: reduced ? 0 : delay,
        ease: "easeOut",
      }}
    >
      {children}
    </motion.div>
  );
}
