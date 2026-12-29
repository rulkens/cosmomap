/**
 * No colour, size or space without a token (docs/superpowers/conventions/ui-ux.md), over the app's
 * and the shared package's CSS modules. A breach is one raw colour, one px font size, or one px
 * length of 2 or more in a gap, padding, margin or radius. Geometry is free: sizes, positions,
 * borders, `calc()` on tokens, `999px` (a pill; tokens.css has no rung for it) and a `mask`, whose
 * colour is only an alpha stencil. The debt (`helpers/conventions/cssTokenDebt.ts`) only shrinks.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { cssStatements } from '../helpers/conventions/cssStatements';
import { CSS_TOKEN_DEBT } from '../helpers/conventions/cssTokenDebt';
import { debtMismatches } from '../helpers/conventions/debtMismatches';
import { walkFiles } from '../helpers/conventions/walkFiles';

const ROOTS = ['src', 'packages/shared/src/components'];

const RAW_COLOUR = /#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\((?!\s*from )/gi;
const FONT_PROPERTY = /^font(?:-size)?$/;
const SPACE_PROPERTY =
  /^(?:(?:row-|column-)?gap|(?:padding|margin)(?:-[a-z-]+)?|border(?:-[a-z]+)*-radius)$/;
const PX = /(\d*\.?\d+)px\b/g;
const CALC_ON_TOKENS = /calc\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)/g;
/** The `/1.4` of the `font` shorthand is a line height, not a size. */
const LINE_HEIGHT = /\/\s*[\d.]+px/;

function rawLengths(property: string, value: string): string[] {
  const isFont = FONT_PROPERTY.test(property);
  if (!isFont && !SPACE_PROPERTY.test(property)) return [];
  const bare = value
    .replace(CALC_ON_TOKENS, (calc) => (calc.includes('var(') ? '' : calc))
    .replace(LINE_HEIGHT, '');
  return [...bare.matchAll(PX)]
    .filter(([, n]) => isFont || (Number(n) >= 2 && Number(n) !== 999))
    .map(([px]) => px);
}

function breaches(file: string): string[] {
  const css = readFileSync(file, 'utf8');
  if (!/#|px|\(/.test(css)) return [];
  return cssStatements(css)
    .filter((statement) => statement.kind === 'declaration')
    .flatMap(({ text, line }) => {
      const colon = text.indexOf(':');
      const property = text.slice(0, colon).trim().toLowerCase();
      if (/^(-webkit-)?mask/.test(property)) return [];
      // A `url(#id)` or a quoted `content` is not a colour.
      const value = text.slice(colon + 1).replace(/url\([^)]*\)|'[^']*'|"[^"]*"/g, '');
      return [
        ...[...value.matchAll(RAW_COLOUR)].map(([colour]) => colour),
        ...rawLengths(property, value),
      ].map((raw) => `line ${line} ${property}: ${raw}`);
    });
}

describe('no colour, size or space without a token', () => {
  it('CSS modules take colours, font sizes and spacing from tokens.css', () => {
    const files = ROOTS.flatMap((root) => walkFiles(root, ['.module.css']));
    expect(files.length).toBeGreaterThan(0);
    const found = new Map(files.map((file) => [file, breaches(file)] as const));
    expect(
      debtMismatches(found, CSS_TOKEN_DEBT),
      'Use a token from packages/shared/src/styles/tokens.css: --color-* / --surface-* / --border-* ' +
        '(another alpha: color-mix(in srgb, var(--token) N%, transparent)), --font-size-*, ' +
        '--space-*, --radius-*.',
    ).toEqual([]);
  });
});
