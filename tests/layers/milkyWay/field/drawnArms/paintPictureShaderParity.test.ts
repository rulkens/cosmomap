/** Risk: the painting shader and the CPU that packs for it drift apart on a shared number. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as constants from '../../../../../src/layers/milkyWay/field/drawnArms/data/drawnArms.constants';

const shader = readFileSync(
  'src/services/gpu/shaders/milkyWay/drawnArms/paintPicture.wesl',
  'utf8',
);
const declared = [...shader.matchAll(/^const (DRAWN_ARMS_\w+)(?:: \w+)? = (.+);$/gm)].map(
  ([, name, value]) => ({
    name: name as keyof typeof constants,
    // `array<f32, n>(a, b)` or one number, with or without its `u` suffix
    value: value!.startsWith('array')
      ? value!
          .slice(value!.indexOf('(') + 1, -1)
          .split(', ')
          .map(Number)
      : Number(value!.replace(/u$/, '')),
  }),
);

describe('paintPicture.wesl constants', () => {
  it.each(declared)('$name is the TS one', ({ name, value }) => {
    expect(value).toEqual(constants[name]);
  });
});
