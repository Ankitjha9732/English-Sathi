export interface OutlineItem {
  id: string;
  title: string;
  page: number;
  endPage: number;
  kind: "chapter" | "page";
}

export interface BookOutlineData {
  items: OutlineItem[];
  chaptered: boolean;
  pageCount: number;
}

const CHAPTER_HEADING_RE =
  /^(chapter|part|book|section|prologue|epilogue|introduction|preface|foreword|afterword|appendix|अध्याय|भाग|प्रस्तावना|प्राक्कथन|उपसंहार|परिशिष्ट)(?=$|[\s.:—–\-0-9])/i;

const NUMBERED_HEADING_RE =
  /^(chapter|part|book|section|अध्याय|भाग)\s+[\w\u0900-\u097F]+[\s.:—–\-]*$/i;

const PLACEHOLDER_TITLE_RE =
  /^(unnamed|untitled|unknown|no title|none|null|n\/a)(\s+(chapter|section|page|title))?$/i;

export function sanitizeDisplayTitle(raw: string): string | null {
  const collapsed = raw.replace(/\s+/g, " ").trim();
  if (!collapsed) return null;
  const stripped = collapsed.replace(/^[\s\-–—:•·]+|[\s\-–—:•·]+$/g, "").trim();
  if (!stripped) return null;
  if (PLACEHOLDER_TITLE_RE.test(stripped)) return null;
  return stripped;
}

function isTitleLikeLine(line: string): boolean {
  if (!line || line.length > 80) return false;
  const words = line.split(/\s+/).filter(Boolean);
  if (words.length === 0 || words.length > 10) return false;
  if (/[.!?…]["'”’)\]]?$/.test(line)) return false;
  if (CHAPTER_HEADING_RE.test(line)) return false;
  if (/^\d+$/.test(line)) return false;
  return true;
}

export interface PageHeading {
  heading: string | null;
  body: string;
}

/**
 * Detects a real chapter heading at the top of an extracted page.
 * Returns the heading plus the page body with the heading lines removed.
 */
export function extractHeadingFromPage(text: string): PageHeading {
  if (!text.trim()) return { heading: null, body: text };

  const rawLines = text.split(/\r?\n/);
  const leading: { index: number; text: string }[] = [];
  for (let index = 0; index < rawLines.length && leading.length < 4; index += 1) {
    const cleaned = rawLines[index].replace(/\s+/g, " ").trim();
    if (cleaned) leading.push({ index, text: cleaned });
  }
  if (leading.length === 0) return { heading: null, body: text };

  const first = leading[0];
  let heading: string | null = null;
  let consumed = 0;

  if (CHAPTER_HEADING_RE.test(first.text) && first.text.length <= 90) {
    const cleaned = sanitizeDisplayTitle(first.text);
    if (cleaned) {
      heading = cleaned;
      consumed = 1;
      if (NUMBERED_HEADING_RE.test(first.text) && leading.length > 1) {
        const next = leading[1];
        if (isTitleLikeLine(next.text)) {
          const nextClean = sanitizeDisplayTitle(next.text);
          if (nextClean) {
            heading = `${cleaned} — ${nextClean}`;
            consumed = 2;
          }
        }
      }
    }
  }

  if (!heading) return { heading: null, body: text };

  const headingLineIndices = new Set(leading.slice(0, consumed).map((line) => line.index));
  const body = rawLines
    .filter((_, index) => !headingLineIndices.has(index))
    .join("\n")
    .replace(/^(?:\s*\n)+/, "")
    .trimStart();

  return { heading, body };
}

export function buildBookOutline(pages: string[]): BookOutlineData {
  const pageCount = pages.length;
  const starts: { page: number; title: string }[] = [];
  const seen = new Set<string>();

  pages.forEach((text, index) => {
    const { heading } = extractHeadingFromPage(text ?? "");
    if (!heading) return;
    const key = heading.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    starts.push({ page: index + 1, title: heading });
  });

  if (starts.length >= 2) {
    const items: OutlineItem[] = [];
    if (starts[0].page > 1) {
      items.push({
        id: "opening",
        title: "Opening pages",
        page: 1,
        endPage: starts[0].page - 1,
        kind: "chapter",
      });
    }
    starts.forEach((start, index) => {
      const next = starts[index + 1];
      items.push({
        id: `chapter-${start.page}`,
        title: start.title,
        page: start.page,
        endPage: next ? next.page - 1 : pageCount,
        kind: "chapter",
      });
    });
    return { items, chaptered: true, pageCount };
  }

  const items: OutlineItem[] = [];
  for (let page = 1; page <= pageCount; page += 1) {
    items.push({
      id: `page-${page}`,
      title: `Page ${page}`,
      page,
      endPage: page,
      kind: "page",
    });
  }
  return { items, chaptered: false, pageCount };
}

export function outlineTitleForPage(outline: BookOutlineData | null, page: number): string | null {
  if (!outline) return null;
  const item = outline.items.find((entry) => page >= entry.page && page <= entry.endPage);
  if (!item) return null;
  if (outline.chaptered) return item.title;
  return `Page ${page}`;
}

export function isItemComplete(
  item: OutlineItem,
  visited: Set<number>,
  pageCount: number
): boolean {
  if (item.kind === "page") return visited.has(item.page);
  const last = Math.min(item.endPage, Math.max(pageCount, item.endPage));
  if (last < item.page) return visited.has(item.page);
  for (let page = item.page; page <= last; page += 1) {
    if (!visited.has(page)) return false;
  }
  return true;
}
