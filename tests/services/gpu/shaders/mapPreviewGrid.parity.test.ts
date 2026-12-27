import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { MAP_PREVIEW_VERTICES } from '../../../../src/layers/milkyWay/field/overlay/data/mapPreviewVertices.constants';

const source = readFileSync(
  'src/services/gpu/shaders/milkyWay/field/mapPreview/discMesh.wesl',
  'utf8',
);
const constant = (name: string): number =>
  Number(new RegExp(`const ${name}: u32 = (\\d+)u;`).exec(source)![1]);

describe('map preview grid', () => {
  // Too few vertices draws a wedge of the disc; too many draws past the last ring.
  it('is drawn with as many vertices as the shader lays out', () => {
    expect(MAP_PREVIEW_VERTICES).toBe(constant('AZIMUTHS') * constant('RINGS') * 6);
  });
});
