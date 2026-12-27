/**
 * What a document's number at `path` (`[]` for every item of a list) must be; `drawn` limits the
 * rule to galaxies that draw the part.
 */
export type RangeRule<T> = readonly [
  path: string,
  holds: readonly [test: (value: number) => boolean, expected: string],
  drawn?: (within: T) => boolean,
];
