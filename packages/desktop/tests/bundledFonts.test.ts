import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { bundledFonts } from '../vite.config';

// The hook keys on fonts.css's path and rebases relative to it, so a move of either file
// otherwise drops the control page's fonts with no build error.
const fontsCss = join(import.meta.dirname, '../../shared/src/styles/fonts.css');

describe('bundledFonts', () => {
  it('points every font of fonts.css at a file on disk', () => {
    const transform = bundledFonts.transform as (code: string, id: string) => string | undefined;
    const out = transform(readFileSync(fontsCss, 'utf8'), fontsCss);
    const urls = [...(out ?? '').matchAll(/url\('([^']+)'\)/g)].map((m) => m[1]!);
    expect(urls.length).toBeGreaterThan(0);
    for (const url of urls) expect(existsSync(resolve(dirname(fontsCss), url)), url).toBe(true);
  });
});
