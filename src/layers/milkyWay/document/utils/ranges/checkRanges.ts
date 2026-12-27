import type { RangeRule } from '../../@types/RangeRule';

/**
 * Throws an Error naming the first number of `within` that breaks a rule. The shape is checked
 * already: a path that is not there belongs to another kind of the value.
 */
export function checkRanges<T>(within: T, rules: readonly RangeRule<T>[], prefix = ''): void {
  for (const [path, [test, expected], drawn] of rules) {
    if (drawn && !drawn(within)) continue;
    let found: [string, unknown][] = [[prefix, within]];
    for (const step of path.split('.')) {
      const list = step.endsWith('[]');
      const key = list ? step.slice(0, -2) : step;
      found = found.flatMap(([at, value]): [string, unknown][] => {
        const next = (value as Record<string, unknown>)[key];
        const to = `${at}${at && !at.endsWith('.') ? '.' : ''}${key}`;
        if (next === undefined) return [];
        return list ? (next as unknown[]).map((item, i) => [`${to}[${i}]`, item]) : [[to, next]];
      });
    }
    for (const [at, value] of found) {
      if (!test(value as number)) throw new Error(`${at}: ${expected} expected, ${value} found`);
    }
  }
}
