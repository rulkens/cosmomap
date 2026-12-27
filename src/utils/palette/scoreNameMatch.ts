import { foldDiacritics } from '../text/foldDiacritics';

// Astronomers write 'NGC 4565' and 'ngc4565' alike.
const SEPARATORS = /[\s-]+/g;

/**
 * How well one palette row's names answer a typed query; higher is better, 0 is
 * no match. Exact name 1000, name prefix 500, name substring 100, description substring 10, each
 * plus the query length, so a longer prefix can outrank a shorter one. Names match with or
 * without their accents.
 */
export function scoreNameMatch(
  entry: { readonly names: readonly string[]; readonly description?: string },
  query: string,
): number {
  const typed = query.trim().toLowerCase();
  const q = foldDiacritics(typed);
  if (q.length === 0) return 0;
  const joined = q.replace(SEPARATORS, '');

  let best = 0;
  for (const name of entry.names) {
    const n = foldDiacritics(name.toLowerCase());
    if (n === q) return 1000 + q.length;
    if (n.startsWith(q)) {
      best = Math.max(best, 500 + q.length);
      continue;
    }
    // Exact and prefix only, so a query cannot match across a word gap. No name starts with a
    // separator, so the first-letter test spares ~48k rows the replace on every keystroke.
    if (joined.length > 0 && n[0] === joined[0]) {
      const bare = n.replace(SEPARATORS, '');
      if (bare === joined) return 1000 + q.length;
      if (bare.startsWith(joined)) {
        best = Math.max(best, 500 + q.length);
        continue;
      }
    }
    if (n.includes(q)) best = Math.max(best, 100 + q.length);
  }
  if (best === 0 && entry.description?.toLowerCase().includes(typed)) return 10 + q.length;
  return best;
}
