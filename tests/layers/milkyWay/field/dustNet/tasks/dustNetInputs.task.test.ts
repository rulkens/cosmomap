import { describe, expect, it } from 'vitest';

import { dustNetInputs } from '../../../../../../src/layers/milkyWay/field/dustNet/tasks/dustNetInputs.task';
import { ISM_MAP_AZ } from '../../../../../../src/layers/milkyWay/field/ismMap/data/ismMapAz';
import { ISM_MAP_RINGS } from '../../../../../../src/layers/milkyWay/field/ismMap/data/ismMapRings';
import { encodeGalaxyMap } from '../../../../../../src/utils/galaxy/encodeGalaxyMap';

const inputsAt = (
  columns: number,
  rings: number,
  values = new Float32Array(columns * rings).fill(1),
) =>
  dustNetInputs({
    dust: encodeGalaxyMap(values, { kind: 'polar', columns, rings, rMin: 0.02 }, 'light'),
    seed: 1,
    radiusKpc: 10,
  });

describe('dustNetInputs', () => {
  it('hands a map at the ISM size over as the finished column, past the network', () => {
    const inputs = inputsAt(ISM_MAP_AZ, ISM_MAP_RINGS);
    // The column is uploaded to a buffer of the map's size and read row for row.
    expect(inputs.column).toHaveLength(ISM_MAP_AZ * ISM_MAP_RINGS);
    expect([inputs.ringStart, inputs.ringStep]).toEqual([0, expect.closeTo(1)]);
  });

  it('leaves a coarser map to the network', () => {
    expect(inputsAt(ISM_MAP_AZ / 2, ISM_MAP_RINGS / 2).column).toBeUndefined();
  });

  // Asked per map, not per galaxy: a hand-drawn arm can put dust on a dustless one.
  it('runs the network for a map only once it holds any dust', () => {
    const map = new Float32Array(192 * 64);
    expect(inputsAt(192, 64, map).column).toEqual(new Float32Array(ISM_MAP_AZ * ISM_MAP_RINGS));
    map[5000] = 1;
    expect(inputsAt(192, 64, map).column).toBeUndefined();
  });

  // The write pass reads the column as ISM_MAP_RINGS long: a longer one loses its outer radii,
  // which is how a measured dust ring went missing.
  it.each([
    [192, 64],
    [192, 128],
    [384, 128],
    [200, 50],
  ])('gives the network a %i x %i map that doubles to the ISM map in both axes', (az, rings) => {
    const inputs = inputsAt(az, rings);
    const doublings = ISM_MAP_AZ / inputs.az;
    expect(Number.isInteger(Math.log2(doublings))).toBe(true);
    expect(inputs.rings * doublings).toBe(ISM_MAP_RINGS);
    expect(inputs.guide).toHaveLength(inputs.az * inputs.rings);
    expect([inputs.az >= az, inputs.rings >= rings]).toEqual([true, true]);
  });
});
