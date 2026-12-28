/** Risk: an arm moved or deleted by hand loses the line the maps were made with. */
import { describe, expect, it } from 'vitest';
import type { GalaxyArmCurve } from '../../../../src/@types/galaxy/GalaxyArmCurve';
import { DEFAULT_GALAXY_LOOK } from '../../../../src/layers/milkyWay/document/data/defaultGalaxyLook.constants';
import { serializeGalaxyDocument } from '../../../../tools/galaxy-document/utils/serializeGalaxyDocument';
import { barredGalaxy } from '../../../layers/milkyWay/document/barredGalaxy';

const [one, two] = barredGalaxy.arms as [GalaxyArmCurve, GalaxyArmCurve];
const moved = { ...two, nodes: two.nodes.map((node) => ({ ...node, angle: node.angle + 0.1 })) };

const written = (arms: readonly GalaxyArmCurve[]) => {
  const galaxy = { ...barredGalaxy, arms, maps: { ...barredGalaxy.maps, curves: [one, two] } };
  const text = serializeGalaxyDocument({ version: 7, galaxy, look: DEFAULT_GALAXY_LOOK });
  return JSON.parse(text).galaxy.maps.curves as unknown[];
};

describe('serializeGalaxyDocument', () => {
  it('writes an arm the maps agree with as its id', () => {
    expect(written([one, two])).toEqual([one.id, two.id]);
  });

  it("writes a moved arm's old line out", () => {
    expect(written([one, moved])).toEqual([one.id, two]);
  });

  it('keeps the line of a deleted arm', () => {
    expect(written([two])).toEqual([one, two.id]);
  });
});
