export type PdfZoomMode = "fit-width" | "fit-page" | "custom";
export type ReaderTheme = "dark" | "sepia" | "light";
export type ReaderFontFamily = "serif" | "sans";
export type ReadingMode = "read" | "original";

export const ZOOM_MIN = 0.4;
export const ZOOM_MAX = 3;
export const ZOOM_STEP = 0.1;

export const MIN_FONT_SIZE = 14;
export const MAX_FONT_SIZE = 24;
export const DEFAULT_FONT_SIZE_MOBILE = 18;
export const DEFAULT_FONT_SIZE_DESKTOP = 19;

export const MIN_LINE_HEIGHT = 1.4;
export const MAX_LINE_HEIGHT = 2.2;
export const LINE_HEIGHT_STEP = 0.05;
export const DEFAULT_LINE_HEIGHT = 1.75;
export const DEFAULT_HINDI_LINE_HEIGHT = 1.9;

export const FONT_KEY = "english-sathi:reader-font-size";
export const LINE_HEIGHT_KEY = "english-sathi:reader-line-height";
export const THEME_KEY = "english-sathi:reader-theme";
export const FAMILY_KEY = "english-sathi:reader-font-family";
export const PAGE_KEY_PREFIX = "english-sathi:reader-page:";

export const SIDEBAR_KEY = "reader:sidebarOpen";
export const TOC_KEY = "reader:tocOpen";
export const VISITED_KEY_PREFIX = "reader:visited:";
export const BOOKMARKS_KEY_PREFIX = "reader:bookmarks:";

export const SELECTION_DEBOUNCE_MS = 220;

export const READER_THEMES: { id: ReaderTheme; label: string; swatch: string }[] = [
  { id: "dark", label: "Dark", swatch: "#18181B" },
  { id: "sepia", label: "Sepia", swatch: "#EFE4CF" },
  { id: "light", label: "Light", swatch: "#FAFAF8" },
];

export const READER_FONT_FAMILIES: { id: ReaderFontFamily; label: string }[] = [
  { id: "serif", label: "Serif" },
  { id: "sans", label: "Sans" },
];

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function roundLineHeight(value: number): number {
  return Math.round(clamp(value, MIN_LINE_HEIGHT, MAX_LINE_HEIGHT) * 100) / 100;
}

export function defaultFontSizeForViewport(): number {
  if (typeof window === "undefined") return DEFAULT_FONT_SIZE_DESKTOP;
  return window.innerWidth >= 768 ? DEFAULT_FONT_SIZE_DESKTOP : DEFAULT_FONT_SIZE_MOBILE;
}
