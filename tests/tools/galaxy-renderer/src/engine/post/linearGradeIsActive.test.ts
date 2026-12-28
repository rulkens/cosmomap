import { describe, expect, it } from 'vitest';
import { DEBUG_VIEWS } from '../../../../../../tools/galaxy-renderer/src/data/debugViews';
import { DEFAULT_LOD_SETTINGS } from '../../../../../../tools/galaxy-renderer/src/data/defaultLodSettings';
import { DEFAULT_RENDER_SETTINGS } from '../../../../../../tools/galaxy-renderer/src/data/defaultRenderSettings';
import { linearGradeIsActive } from '../../../../../../tools/galaxy-renderer/src/engine/post/linearGradeIsActive';

describe('linearGradeIsActive', () => {
  const render = { ...DEFAULT_RENDER_SETTINGS, ...DEFAULT_LOD_SETTINGS };

  it('leaves a debug view that stands alone uncoloured, and grades a mix', () => {
    for (const { intensityKey } of Object.values(DEBUG_VIEWS)) {
      expect(linearGradeIsActive({ ...render, [intensityKey]: 1 })).toBe(false);
      expect(linearGradeIsActive({ ...render, [intensityKey]: 0.5 })).toBe(true);
    }
  });
});
