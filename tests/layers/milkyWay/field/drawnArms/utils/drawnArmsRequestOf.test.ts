/** Risk: a measured galaxy gets generated light. */
import { describe, expect, it } from 'vitest';
import { drawnArmsRequestOf } from '../../../../../../src/layers/milkyWay/field/drawnArms/utils/drawnArmsRequestOf';
import { invented } from '../../drawnArms/inventedSpiral';

describe('drawnArmsRequestOf', () => {
  it('asks for every invented spiral, unedited too, and for nothing else', () => {
    for (const type of ['Sa', 'SBc']) expect(drawnArmsRequestOf(invented(type))).not.toBeNull();
    for (const type of ['E3', 'S0', 'Irr']) expect(drawnArmsRequestOf(invented(type))).toBeNull();
    const galaxy = invented('Sb');
    const old = {
      grid: { kind: 'polar', columns: 2, rings: 2, rMin: 0.02 },
      bytes: btoa(String.fromCharCode(255, 255, 128, 128)),
    } as const;
    const measured = {
      ...galaxy,
      sources: { ...galaxy.sources, 'maps.old': { kind: 'measured', from: 'a photo' } as const },
      maps: { ...galaxy.maps, old },
    };
    expect(drawnArmsRequestOf(measured)).toBeNull();
  });

  it('is unmoved by what the painter does not read', () => {
    const galaxy = invented('SBb');
    const other = {
      ...galaxy,
      dust: { ...galaxy.dust, meanAv: 3, height: 0.1 },
      disc: { ...galaxy.disc, height: 0.2, light: 9 },
      halo: { ...galaxy.halo, light: 1 },
      // a hand edit is redrawn over the picture, not painted into it
      arms: galaxy.arms.slice(1),
    };
    expect(drawnArmsRequestOf(other)).toEqual(drawnArmsRequestOf(galaxy));
    expect(drawnArmsRequestOf({ ...galaxy, seed: 8 })).not.toEqual(drawnArmsRequestOf(galaxy));
  });

  it('paints a measured galaxy whose maps are one column wide, keeping their amounts', () => {
    const galaxy = invented('Sb');
    const map = {
      grid: { kind: 'polar', columns: 1, rings: 2, rMin: 0.02 },
      bytes: btoa(String.fromCharCode(255, 128)),
    } as const;
    const request = drawnArmsRequestOf({
      ...galaxy,
      sources: { ...galaxy.sources, 'maps.old': { kind: 'measured', from: 'a photo' } },
      maps: { ...galaxy.maps, dust: map, old: map, young: map, colour: map },
    });
    expect(request?.rings?.young[0]).toBeGreaterThan(request!.rings!.young[1]!);
  });

  it('reads invented arms over measured rings on the invented scale, not the traced one', () => {
    const galaxy = invented('Sb');
    const map = {
      grid: { kind: 'polar', columns: 1, rings: 2, rMin: 0.02 },
      bytes: btoa(String.fromCharCode(255, 128)),
    } as const;
    const ringed = {
      ...galaxy,
      sources: { ...galaxy.sources, 'maps.old': { kind: 'measured', from: 'a photo' } as const },
      maps: { ...galaxy.maps, dust: map, old: map, young: map, colour: map },
    };
    expect(drawnArmsRequestOf(ringed)!.usualContrast).toBe(
      drawnArmsRequestOf(galaxy)!.usualContrast,
    );
  });
});
