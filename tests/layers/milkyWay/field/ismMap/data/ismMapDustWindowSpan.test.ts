import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  ISM_MAP_DUST_WINDOW_LEVELS,
  ISM_MAP_DUST_WINDOW_LEVEL_STEP_PC,
} from '../../../../../../src/layers/milkyWay/field/ismMap/data/ismMapDustWindow.constants';

const shapeBake = readFileSync(
  'src/services/gpu/shaders/milkyWay/field/dustShapeBake.wesl',
  'utf8',
);

describe('the camera window', () => {
  it('holds every height the shape volume holds dust at, or the dust ends in a step', () => {
    const span = Number(/const SPAN: f32 = ([\d.]+);/.exec(shapeBake)?.[1]);
    expect(ISM_MAP_DUST_WINDOW_LEVELS * ISM_MAP_DUST_WINDOW_LEVEL_STEP_PC).toBe(2 * span);
  });
});
