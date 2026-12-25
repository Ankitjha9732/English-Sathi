"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type WebkitDocument = Document & {
  webkitFullscreenEnabled?: boolean;
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => void;
};

type WebkitElement = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
};

function canUseNativeFullscreen(element: HTMLElement | null): boolean {
  if (typeof document === "undefined" || !element) return false;
  const doc = document as WebkitDocument;
  const enabled = Boolean(doc.fullscreenEnabled || doc.webkitFullscreenEnabled);
  if (!enabled) return false;
  const el = element as WebkitElement;
  return (
    typeof el.requestFullscreen === "function" ||
    typeof el.webkitRequestFullscreen === "function"
  );
}

export function useFullscreen<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [cssFallback, setCssFallback] = useState(false);

  const enter = useCallback(async () => {
    const el = ref.current;
    if (!el) return;

    // CSS fallback for iOS Safari and browsers without element fullscreen.
    if (!canUseNativeFullscreen(el)) {
      setCssFallback(true);
      setIsFullscreen(true);
      return;
    }

    try {
      if (typeof el.requestFullscreen === "function") {
        await el.requestFullscreen();
      } else {
        await (el as WebkitElement).webkitRequestFullscreen?.();
      }
      setIsFullscreen(true);
    } catch {
      setCssFallback(true);
      setIsFullscreen(true);
    }
  }, []);

  const exit = useCallback(async () => {
    if (cssFallback) {
      setCssFallback(false);
      setIsFullscreen(false);
      return;
    }

    const doc = document as WebkitDocument;
    try {
      if (doc.fullscreenElement) {
        await doc.exitFullscreen();
      } else if (doc.webkitFullscreenElement && doc.webkitExitFullscreen) {
        doc.webkitExitFullscreen();
      }
    } catch {
      // Ignore exit failures — state is resynced below.
    }
    setIsFullscreen(false);
  }, [cssFallback]);

  const toggle = useCallback(() => {
    void (isFullscreen ? exit() : enter());
  }, [isFullscreen, enter, exit]);

  // Sync button state with browser events (Esc, browser toolbar exit, etc.)
  // and lock page scroll while fullscreen (native or CSS fallback).
  useEffect(() => {
    const doc = document as WebkitDocument;

    const sync = () => {
      const active = Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
      if (!active && !cssFallback) setIsFullscreen(false);
      document.body.style.overflow = active || cssFallback ? "hidden" : "";
    };

    sync();
    document.addEventListener("fullscreenchange", sync);
    document.addEventListener("webkitfullscreenchange", sync);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && cssFallback) exit();
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("fullscreenchange", sync);
      document.removeEventListener("webkitfullscreenchange", sync);
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
  }, [cssFallback, exit]);

  // Leave browser fullscreen and restore scrolling on unmount (route change).
  useEffect(() => {
    return () => {
      const doc = document as WebkitDocument;
      try {
        if (doc.fullscreenElement) {
          void doc.exitFullscreen().catch(() => {});
        } else if (doc.webkitFullscreenElement && doc.webkitExitFullscreen) {
          doc.webkitExitFullscreen();
        }
      } catch {
        // Best-effort cleanup.
      }
      document.body.style.overflow = "";
    };
  }, []);

  return { ref, isFullscreen, toggle, cssFallback };
}
