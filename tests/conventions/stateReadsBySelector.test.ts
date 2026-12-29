/**
 * No inline function passed to `select(` or `useAppSelector(` reads a property of the state: the
 * read belongs in a named selector, so the state's shape is spelled in one place. A text check
 * rather than a parse, over `src/`. `(s) => s` and functions that only call selectors are free.
 * `DEBT` only shrinks.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { debtMismatches } from '../helpers/conventions/debtMismatches';
import { walkFiles } from '../helpers/conventions/walkFiles';

const DEBT: Readonly<Record<string, number>> = {
  'src/state/exhibits/exhibitBodySaga.ts': 1,
};

const COMMENT = /\/\*[\s\S]*?\*\/|(?<![:\\])\/\/.*$/gm;
/** A call whose first argument is an arrow; group 1 is a plain parameter, unset when destructured. */
const INLINE =
  /\b(?:select|useAppSelector)(?:<[^()]*>)?\(\s*(?=(?:\(\s*(?:([A-Za-z_$][\w$]*)[^()]*|[{[][^()]*)\)[^=(){};]*|([A-Za-z_$][\w$]*)\s*)=>)/g;

/** The first argument: from `start` to the comma or bracket that ends it. */
function argumentAt(source: string, start: number): string {
  let depth = 0;
  let end = start;
  for (; end < source.length; end++) {
    const c = source[end]!;
    if ('([{'.includes(c)) depth++;
    else if (')]}'.includes(c)) depth--;
    if (depth < 0 || (depth === 0 && c === ',')) break;
  }
  return source.slice(start, end);
}

function inlineReads(file: string): string[] {
  const text = readFileSync(file, 'utf8');
  if (!/select\b|useAppSelector/.test(text)) return [];
  const source = text.replace(COMMENT, '');
  return [...source.matchAll(INLINE)].flatMap((call) => {
    const argument = argumentAt(source, call.index + call[0].length);
    const param = (call[1] ?? call[2])?.replace(/\$/g, '\\$');
    // A destructured parameter is itself a read.
    const reads =
      param === undefined || new RegExp(`(?<![\\w$.])${param}\\s*(\\?\\.|\\.|\\[)`).test(argument);
    return reads ? [argument.replace(/\s+/g, ' ').trim()] : [];
  });
}

describe('state is read through named selectors', () => {
  it('no inline select or useAppSelector function reads a property of the state', () => {
    const files = walkFiles('src', ['.ts', '.tsx']);
    expect(files.length).toBeGreaterThan(0);
    const found = new Map(files.map((file) => [file, inlineReads(file)] as const));
    expect(
      debtMismatches(found, DEBT),
      "Move the read into a named selector in the slice's selectors file (reuse one if it exists), " +
        'then select(selectX) or select(selectX, arg); in a component ' +
        'useAppSelector((s) => selectX(s, arg)).',
    ).toEqual([]);
  });
});
