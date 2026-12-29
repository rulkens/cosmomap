/** Risk: a measured galaxy gets generated light. */
import { describe, expect, it } from 'vitest';
import { drawnArmsRequestOf } from '../../../../../../src/layers/milkyWay/field/drawnArms/utils/drawnArmsRequestOf';
import { drawnSpiral } from '../drawnSpiral';

describe('drawnArmsRequestOf', () => {
  it('asks for a galaxy with curves and no measured maps, and for no other', () => {
    const galaxy = drawnSpiral();
    expect(drawnArmsRequestOf(galaxy)).not.toBeNull();
    expect(drawnArmsRequestOf({ ...galaxy, maps: { ...galaxy.maps, curves: [] } })).toBeNull();
    const measured = {
      ...galaxy,
      sources: { ...galaxy.sources, 'maps.old': { kind: 'measured', from: 'a photo' } as const },
    };
    expect(drawnArmsRequestOf(measured)).toBeNull();
  });

  it('is unmoved by what the painter does not read', () => {
    const galaxy = drawnSpiral();
    const other = {
      ...galaxy,
      dust: { ...galaxy.dust, meanAv: 3, height: 0.1 },
      disc: { ...galaxy.disc, height: 0.2, light: 9 },
      halo: { ...galaxy.halo, light: 1 },
      // a hand edit is redrawn over the picture, not painted into it
      arms: [],
    };
    expect(drawnArmsRequestOf(other)).toEqual(drawnArmsRequestOf(galaxy));
    expect(drawnArmsRequestOf({ ...galaxy, seed: 8 })).not.toEqual(drawnArmsRequestOf(galaxy));
  });

  it('paints a measured galaxy whose maps are one column wide, keeping their amounts', () => {
    const galaxy = drawnSpiral();
    const map = {
      grid: { kind: 'polar', columns: 1, rings: 2, rMin: 0.02 },
      codes: Uint8Array.of(255, 128),
    } as const;
    const request = drawnArmsRequestOf({
      ...galaxy,
      sources: { ...galaxy.sources, 'maps.old': { kind: 'measured', from: 'a photo' } },
      maps: { ...galaxy.maps, dust: map, old: map, young: map, colour: map },
    });
    expect(request?.rings?.young[0]).toBeGreaterThan(request!.rings!.young[1]!);
  });

  it('reads invented arms over measured rings on the invented scale, not the traced one', () => {
    const galaxy = drawnSpiral();
    const map = {
      grid: { kind: 'polar', columns: 1, rings: 2, rMin: 0.02 },
      codes: Uint8Array.of(255, 128),
    } as const;
    const measured = { kind: 'measured', from: 'a photo' } as const;
    const ringed = {
      ...galaxy,
      sources: {
        ...galaxy.sources,
        'maps.old': measured,
        arms: { kind: 'invented', from: 'a seed' } as const,
      },
      maps: { ...galaxy.maps, dust: map, old: map, young: map, colour: map },
    };
    expect(drawnArmsRequestOf(ringed)!.usualContrast).toBe(
      drawnArmsRequestOf(galaxy)!.usualContrast,
    );
  });
});
