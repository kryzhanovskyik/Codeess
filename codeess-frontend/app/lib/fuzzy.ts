import Fuse, { type IFuseOptions, type FuseResultMatch } from "fuse.js";

/** Expand Fuse.js range-based match indices into a flat array of char positions. */
function expandRanges(matches: readonly FuseResultMatch[]): number[] {
  const out: number[] = [];
  for (const match of matches) {
    for (const [start, end] of match.indices) {
      for (let i = start; i <= end; i++) out.push(i);
    }
  }
  return out;
}

/**
 * Filter and sort an array of items by fuzzy match score using Fuse.js.
 * Returns items with matched character indices attached for highlighting.
 */
export function fuzzyFilter<T>(
  items: T[],
  query: string,
  getText: (item: T) => string
): { item: T; indices: number[] }[] {
  if (!query.trim()) {
    return items.map((item) => ({ item, indices: [] }));
  }

  type Wrapped = { item: T; _text: string };

  const options: IFuseOptions<Wrapped> = {
    includeScore: true,
    includeMatches: true,
    threshold: 0.4,
    keys: ["_text"],
  };

  // Wrap items so Fuse can search the derived text field
  const wrapped: Wrapped[] = items.map((item) => ({ item, _text: getText(item) }));
  const fuse = new Fuse(wrapped, options);

  return fuse.search(query).map(({ item: { item }, matches }) => ({
    item,
    indices: matches ? expandRanges(matches) : [],
  }));
}
