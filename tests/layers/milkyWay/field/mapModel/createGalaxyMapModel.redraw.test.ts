/** Risk: a measured galaxy redrawn from its arms loses the light or bulge its document states. */
import { describe, expect, it } from 'vitest';
import { DEFAULT_GALAXY_LOOK } from '../../../../../src/layers/milkyWay/document/data/defaultGalaxyLook.constants';
import { fieldHostTuningOfDocument } from '../../../../../src/layers/milkyWay/document/utils/fieldHostTuningOfDocument';
import { drawnArmsRequestOf } from '../../../../../src/layers/milkyWay/field/drawnArms/utils/drawnArmsRequestOf';
import { drawnMapsOf } from '../../../../../src/layers/milkyWay/field/dustPatches/drawnMaps/drawnMapsOf';
import { LIGHT_MAP_REACH } from '../../../../../src/layers/milkyWay/field/lightGuide/data/lightMap.constants';
import { createGalaxyMapModel } from '../../../../../src/layers/milkyWay/field/mapModel/createGalaxyMapModel';
import { MILKY_WAY_LUMINOSITY } from '../../../../../src/layers/milkyWay/field/mapModel/data/milkyWayLuminosity.constants';
import type { MapHostTuning } from '../../../../../src/layers/milkyWay/field/host/@types/MapHostTuning';
import { unitsOfKpc } from '../../../../../src/utils/galaxy/unitsOfKpc';
import { invented } from '../drawnArms/inventedSpiral';

const made = invented('Sb');
// m51's measured numbers.
const measured = {
  ...made,
  disc: { ...made.disc, light: 1.284, gr: 0.508 },
  bulge: { ...made.bulge, light: 0.169, radius: 0.0313 },
  dust: { ...made.dust, meanAv: 0.408 },
};
const request = drawnArmsRequestOf(measured)!;
const side = Math.round((2 * measured.radiusKpc) / 0.1);
// A plain disc stands for the quilt's light, which needs a GPU: the encoding is the real one.
const at = (i: number) => ((i + 0.5) * 2) / side - 1;
const words = new Uint32Array(3 * side * side);
const floats = new Float32Array(words.buffer);
for (let i = 0; i < side * side; i++) {
  const r = Math.hypot(at(i % side), at(Math.floor(i / side)));
  const value = r < 1 ? Math.exp(-r / 0.3) : 0;
  const code = (share: number) => Math.round(255 * Math.sqrt(share));
  words[3 * i] =
    code(value) | (code(value) << 8) | (code(value) << 16) | (code(value ** 0.69) << 24);
  words[3 * i + 1] = 128; // one colour everywhere
  floats[3 * i + 2] = value;
}
const generated = drawnMapsOf(words, side, request);

/** The old light layer's flux, as a share of the old light the disc states. */
const oldShare = (mips: readonly Uint32Array[]) => {
  const flux = mips[0]!.subarray(0, 512 * 512).reduce((sum, word) => {
    const scale = 2 ** ((word >>> 27) - 24);
    const channel = (shift: number) => ((word >>> shift) & 511) * scale;
    return sum + 0.2126 * channel(0) + 0.7152 * channel(9) + 0.0722 * channel(18);
  }, 0);
  const outerRadius = unitsOfKpc(measured.radiusKpc);
  const texel = (2 * LIGHT_MAP_REACH) / 512;
  const stated = measured.disc.light * (1 - measured.disc.youngShare);
  return (flux * texel ** 2) / (MILKY_WAY_LUMINOSITY / outerRadius ** 2) / stated;
};

describe('createGalaxyMapModel with maps generated from the arms', () => {
  it("keeps the galaxy's disc light, colour, bulge and dust amount", () => {
    const { look } = fieldHostTuningOfDocument(measured, DEFAULT_GALAXY_LOOK) as MapHostTuning;
    const input = { galaxy: measured, look };
    const stored = createGalaxyMapModel()({ ...input, generated: null });
    const redrawn = createGalaxyMapModel()({ ...input, generated });

    expect(oldShare(redrawn.lightMap!.mips)).toBeCloseTo(1, 2);
    // the disc's colour, the bulge and the bar
    expect(redrawn.lightMap!.uniforms).toEqual(stored.lightMap!.uniforms);
    expect(redrawn.lightMap!.central).toEqual(stored.lightMap!.central);
    expect(redrawn.dustNumbers.meanAv).toBe(0.408);
  }, 30_000);
});
