/**
 * Risk: an arm edit redraws already redrawn maps, redraws them again on every slider move, or
 * leaves something behind once undone.
 */
import { describe, expect, it } from 'vitest';
import type { GalaxyArmCurve } from '../../../../../src/@types/galaxy/GalaxyArmCurve';
import { DEFAULT_GALAXY_LOOK } from '../../../../../src/layers/milkyWay/document/data/defaultGalaxyLook.constants';
import { fieldHostTuningOfDocument } from '../../../../../src/layers/milkyWay/document/utils/fieldHostTuningOfDocument';
import type { GeneratedMaps } from '../../../../../src/layers/milkyWay/@types/galaxy/GeneratedMaps';
import { encodeGalaxyMap } from '../../../../../src/utils/galaxy/encodeGalaxyMap';
import { createGalaxyMapModel } from '../../../../../src/layers/milkyWay/field/mapModel/createGalaxyMapModel';
import { mapDustHeightOf } from '../../../../../src/layers/milkyWay/field/dust/utils/mapDustHeightOf';
import type { GalaxyFieldMixtureInput } from '../../../../../src/layers/milkyWay/field/mixture/@types/GalaxyFieldMixtureInput';
import { fieldMixtureInputOf } from '../../../../../src/layers/milkyWay/field/stages/utils/fieldMixtureInputOf';
import { barredGalaxy } from '../../document/barredGalaxy';

const from = barredGalaxy.maps.curves;
const moved: readonly GalaxyArmCurve[] = from.map((curve) => ({
  ...curve,
  nodes: curve.nodes.map((node) => ({ ...node, angle: node.angle + 0.3 })),
}));
const stored = barredGalaxy;
const tuning = fieldHostTuningOfDocument(stored, DEFAULT_GALAXY_LOOK);
const input = (patch: Partial<GalaxyFieldMixtureInput> = {}): GalaxyFieldMixtureInput => ({
  ...fieldMixtureInputOf(tuning),
  ...patch,
});
const flat = encodeGalaxyMap(new Float32Array(64), { kind: 'square', size: 8 }, 'light');
const generated: GeneratedMaps = {
  dust: flat,
  old: flat,
  young: flat,
  lineLight: flat,
  colour: flat,
  regions: [],
  edge: { radius: 1, beyond: 'fades' },
};
const edited = input({ galaxy: { ...stored, arms: moved }, generated });

describe('createGalaxyMapModel with edited arms', () => {
  it('draws the edited arms, over maps made once however the other sliders move', () => {
    const model = createGalaxyMapModel();
    const made = model(edited).mapDust!;
    expect(made.dust).not.toBe(stored.maps.dust);

    // Another extras list and tuning object: the maps stand.
    const again = model({ ...edited, extras: [], fieldTuning: { ...tuning.field } }).mapDust!;
    expect(again.dust).toBe(made.dust);
  });

  it('draws the stored maps again once the curves are back', () => {
    const model = createGalaxyMapModel();
    const opened = model(input({ galaxy: stored })).mapDust!;
    model(edited);
    const arms = structuredClone(stored.maps.curves);
    const back = model(input({ galaxy: { ...stored, arms }, generated })).mapDust!;
    expect(back.dust).toBe(opened.dust);
  });
});

/** Risk: the bulge is drawn behind the dust, or keeps the layer of a height no longer stated. */
describe('createGalaxyMapModel central light', () => {
  it("carries the dust layer's height, as it now reads", () => {
    const model = createGalaxyMapModel();
    const thick = { ...stored, dust: { ...stored.dust, height: 2 * stored.dust.height } };
    const first = model(input({ galaxy: stored })).lightMap!.dustHeight;

    expect(first).toBeCloseTo(mapDustHeightOf({ ...stored.dust, radiusKpc: stored.radiusKpc }), 9);
    expect(model(input({ galaxy: thick })).lightMap!.dustHeight).toBeCloseTo(2 * first, 9);
  });
});
