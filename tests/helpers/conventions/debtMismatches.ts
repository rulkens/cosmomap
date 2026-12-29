/**
 * Holds a sweep's findings against its shrink-only debt rows: one row per file, the exact number of
 * breaches it has today. More is a new breach; fewer is a stale row that would let one back in.
 */
export function debtMismatches(
  found: ReadonlyMap<string, readonly string[]>,
  debt: Readonly<Record<string, number>>,
): string[] {
  return [...new Set([...found.keys(), ...Object.keys(debt)])].flatMap((file) => {
    const breaches = found.get(file) ?? [];
    const count = breaches.length;
    const row = debt[file] ?? 0;
    if (count === row) return [];
    if (count > row)
      return [`${file}: ${count} breach(es), its debt row allows ${row}: ${breaches.join(' | ')}`];
    return [`${file}: ${count} breach(es), its debt row says ${row}; lower it (drop it at 0).`];
  });
}
