// The shim lives under tools/, outside the tsconfig that checks tests.
/// <reference path="../../../tools/vendor-types/opentype.js.d.ts" />
import { readFileSync } from 'node:fs';
import { parse } from 'opentype.js';
import { describe, expect, it } from 'vitest';

import {
  LETTER_SPACING_EM,
  WORD,
  WORD_OUTLINE,
} from '../../../packages/shared/src/data/wordmarkDrawing.constants';

describe('WORD_OUTLINE', () => {
  // To remake it, paste this test's "expected" path into wordmarkDrawing.constants.ts.
  it('is WORD set in the display face, as the press kit logo draws it', () => {
    const font = readFileSync('tools/site/fonts/CormorantGaramond-SemiBold.ttf');
    const face = parse(
      font.buffer.slice(font.byteOffset, font.byteOffset + font.byteLength) as ArrayBuffer,
    );
    const path = face.getPath(WORD, 0, 0, 100, { letterSpacing: LETTER_SPACING_EM });
    expect(WORD_OUTLINE).toBe(path.toPathData(1));
  });
});
