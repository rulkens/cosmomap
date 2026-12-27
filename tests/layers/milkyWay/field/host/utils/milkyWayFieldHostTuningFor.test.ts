/** Risk: the app draws a named document as something else, or a bad file takes the galaxy away. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { GalaxyDocument } from '../../../../../../src/layers/milkyWay/document/@types/GalaxyDocument';
import { DEFAULT_GALAXY_LOOK } from '../../../../../../src/layers/milkyWay/document/data/defaultGalaxyLook.constants';
import { loadMilkyWayDocument } from '../../../../../../src/layers/milkyWay/field/host/utils/loadMilkyWayDocument';
import { milkyWayFieldHostTuningFor } from '../../../../../../src/layers/milkyWay/field/host/utils/milkyWayFieldHostTuningFor';
import { fieldMixtureInputOf } from '../../../../../../src/layers/milkyWay/field/stages/utils/fieldMixtureInputOf';
import { barredGalaxy } from '../../../document/barredGalaxy';

const document: GalaxyDocument = { version: 6, galaxy: barredGalaxy, look: DEFAULT_GALAXY_LOOK };

describe('milkyWayFieldHostTuningFor', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  // The host re-tunes on identity, so a fresh object each frame is a silent cost.
  it('holds one value until the strength moves, and carries the strength to Map', () => {
    const tuningFor = milkyWayFieldHostTuningFor(document);
    expect(tuningFor(true, 1)).toBe(tuningFor(true, 1));
    const cinematic = tuningFor(true, 2);
    expect(cinematic.render.colourStrength).toBe(2);
    expect(tuningFor(true, 2)).toBe(cinematic);
    expect(tuningFor(false, 2).render.colourStrength).toBe(2);
  });

  it('the frozen Field model takes no strength', () => {
    const tuningFor = milkyWayFieldHostTuningFor();
    expect(tuningFor(true, 2).render.colourStrength).toBe(1);
    expect(tuningFor(true, 2)).toBe(tuningFor(true, 1));
  });

  it('draws a Map document as Map, never as Field, with and without dust', () => {
    const tuningFor = milkyWayFieldHostTuningFor(document);
    for (const dust of [true, false]) {
      expect(fieldMixtureInputOf(tuningFor(dust)).model).toBe('map');
    }
    expect(tuningFor(true).galaxy!.dust.meanAv).toBe(barredGalaxy.dust.meanAv);
    expect(tuningFor(false).galaxy!.dust.meanAv).toBe(0);
  });

  it('keeps the shipped galaxy when the file is no document', async () => {
    vi.stubGlobal('window', { location: { search: '?milkyWayPreset=/p.json' } });
    vi.stubGlobal('fetch', async () => new Response('{"p":{},"r":{},"f":{}}'));
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(await loadMilkyWayDocument()).toBeNull();
    expect(String(warn.mock.calls[0]![1])).toContain('version');
  });
});
