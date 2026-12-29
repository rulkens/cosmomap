import type { Galaxy } from '../../../../../src/layers/milkyWay/@types/galaxy/Galaxy';
import type { GalaxyMap } from '../../../../../src/@types/galaxy/GalaxyMap';

const flat: GalaxyMap = {
  grid: { kind: 'polar', columns: 2, rings: 2, rMin: 0.02 },
  codes: Uint8Array.of(255, 255, 128, 128),
};

const arm = (id: string, start: number) => ({
  id,
  kind: 'arm' as const,
  parent: null,
  look: null,
  significance: 1,
  nodes: [0, 1, 2, 3, 4].map((i) => ({
    angle: start + i,
    radius: 0.2 + 0.15 * i,
    width: 0.05,
    contrast: 0.5,
  })),
});

/** A two-armed spiral with a bar, holding only what `drawnArmsRequestOf` reads. */
export const drawnSpiral = (seed = 7) =>
  ({
    id: 'spiral',
    seed,
    radiusKpc: 15,
    bar: { light: 1, angle: 0, length: 0.25, width: 0.1 },
    disc: {},
    maps: {
      curves: [arm('a', 0), arm('b', Math.PI)],
      dust: flat,
      old: flat,
      young: flat,
      colour: flat,
    },
    sources: { 'maps.old': { kind: 'invented', from: 'a seed' } },
  }) as unknown as Galaxy;
