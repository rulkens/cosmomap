/**
 * Risk: something of the galaxy opened before stays on, or a slider, reset or drawn picture takes
 * more (or less) than the open galaxy's own values.
 */
import { parseGalaxyDocument } from '../../../../../src/layers/milkyWay/document/utils/parseGalaxyDocument';
import { packGalaxyMaps } from '../../../../../src/layers/milkyWay/document/utils/maps/packGalaxyMaps';
import { describe, expect, it, vi } from 'vitest';
import type { GalaxyDocument } from '../../../../../src/layers/milkyWay/document/@types/GalaxyDocument';
import { DEFAULT_GALAXY_LOOK } from '../../../../../src/layers/milkyWay/document/data/defaultGalaxyLook.constants';
import { GALAXY_MEASURES } from '../../../../../src/layers/milkyWay/document/data/galaxyMeasures.constants';
import { changedValues } from '../../../../../tools/galaxy-renderer/src/state/document/changedValues';
import { documentChanges } from '../../../../../tools/galaxy-renderer/src/state/document/documentChanges';
import { openGalaxyDocument } from '../../../../../tools/galaxy-renderer/src/state/document/openGalaxyDocument';
import { renderForEngine } from '../../../../../tools/galaxy-renderer/src/state/document/renderForEngine';
import { withLoadedValues } from '../../../../../tools/galaxy-renderer/src/state/document/withLoadedValues';
import { createGalaxyStore } from '../../../../../tools/galaxy-renderer/src/state/createStore';
import { debugPatched } from '../../../../../tools/galaxy-renderer/src/state/slices/debugSlice';
import {
  documentOpened,
  fieldQualityPatched,
  fieldTuningPatched,
  galaxyEdited,
  lookModelSet,
  lookPatched,
  spriteCloudPatched,
} from '../../../../../tools/galaxy-renderer/src/state/slices/documentSlice';
import { viewPatched } from '../../../../../tools/galaxy-renderer/src/state/slices/viewSlice';
import { serializeGalaxyDocument } from '../../../../../src/layers/milkyWay/document/utils/serializeGalaxyDocument';
import { galaxyValueNames } from '../../../../../src/layers/milkyWay/document/utils/galaxyValueNames';
import { barredGalaxy } from '../../../../layers/milkyWay/document/barredGalaxy';

const a: GalaxyDocument = { version: 7, galaxy: barredGalaxy, look: DEFAULT_GALAXY_LOOK };
const b: GalaxyDocument = {
  version: 7,
  galaxy: { ...barredGalaxy, id: 'b', radiusKpc: barredGalaxy.radiusKpc * 2 },
  look: { ...DEFAULT_GALAXY_LOOK, model: 'field' },
  view: { colourStrength: 2 },
};

/** What an open decides; app chrome is the person's. */
const opened = (store: ReturnType<typeof createGalaxyStore>) => {
  const { document, view, debug, ui } = store.getState();
  return { document, view, debug, loaded: ui.loaded };
};

const changesOf = (store: ReturnType<typeof createGalaxyStore>) => {
  const { document, view, debug, extras, ui } = store.getState();
  const { galaxy, look } = document;
  return documentChanges({
    loaded: ui.loaded!,
    galaxy: galaxy!.now,
    look,
    view,
    debug,
    extras,
  });
};

describe('an open galaxy document', () => {
  it('opens B after edits to A as it opens B fresh, in one action', () => {
    const fresh = createGalaxyStore();
    fresh.dispatch(documentOpened(b));

    const used = createGalaxyStore();
    used.dispatch(documentOpened(a));
    used.dispatch(galaxyEdited({ galaxy: { ...a.galaxy, seed: 9 }, step: 'seed' }));
    used.dispatch(lookPatched({ map: { ...a.look.map, dustDetail: 0 } }));
    used.dispatch(viewPatched({ exposure: 3 }));
    used.dispatch(debugPatched({ dustViewIntensity: 1 }));
    used.dispatch(fieldQualityPatched({ cutFloor: 0.0017 }));
    const listener = vi.fn();
    used.subscribe(listener);
    used.dispatch(documentOpened(b));

    expect(listener).toHaveBeenCalledTimes(1);
    expect(opened(used)).toEqual(opened(fresh));
  });

  it('switching model and back keeps its settings', () => {
    const store = createGalaxyStore();
    store.dispatch(documentOpened(a));
    store.dispatch(fieldQualityPatched({ cutFloor: 0.0017 }));
    store.dispatch(spriteCloudPatched({ softness: 0.25 }));
    const { look } = store.getState().document;
    for (const model of ['field', 'sprites', 'map'] as const) store.dispatch(lookModelSet(model));
    expect(store.getState().document.look).toEqual(look);
  });

  it('a Field edit never touches the galaxy', () => {
    const store = createGalaxyStore();
    store.dispatch(documentOpened({ ...a, look: { ...a.look, model: 'field' } }));
    const { galaxy, look } = store.getState().document;
    const { disc } = look.field.tuning;
    store.dispatch(fieldTuningPatched({ disc: { ...disc, enabled: false } }));
    store.dispatch(fieldQualityPatched({ starGrainWarpAmp: 2 }));
    store.dispatch(lookPatched({ field: { ...look.field, exposure: 2 } }));
    store.dispatch(viewPatched({ colourStrength: 2 }));
    store.dispatch(debugPatched({ ismMapViewIntensity: 1 }));
    expect(store.getState().document.galaxy).toBe(galaxy);
  });

  it('counts only what the model in view shows, and a reset takes it back to nothing', () => {
    const store = createGalaxyStore();
    store.dispatch(documentOpened(a));
    const lane = GALAXY_MEASURES['dust.meanAv'].write!(barredGalaxy, 2);
    store.dispatch(galaxyEdited({ galaxy: lane, step: 'dust' }));
    store.dispatch(fieldQualityPatched({ cutFloor: 0.0017 }));
    expect(changesOf(store).count).toBe(1);

    store.dispatch(lookModelSet('field'));
    const changes = changesOf(store);
    expect(changes.count).toBe(1);
    store.dispatch(lookPatched(changes.look!));
    expect(changesOf(store).count).toBe(0);
    expect(store.getState().document.galaxy!.now.dust.meanAv).toBe(2);
  });

  it("takes Map's render settings from Map's look, Field's from its own", () => {
    const store = createGalaxyStore();
    const quality = { ...a.look.map.quality, light: 5 };
    store.dispatch(documentOpened({ ...a, look: { ...a.look, map: { ...a.look.map, quality } } }));
    expect(renderForEngine(store.getState()).fieldDivisor).toBe(5);
    store.dispatch(lookModelSet('field'));
    expect(renderForEngine(store.getState()).fieldDivisor).toBe(a.look.field.quality.fieldDivisor);
  });

  // Map shows no debug sliders, so a view left on would dim it with nothing to undo it.
  it('keeps the debug views left on in Field off Map, and on again back in Field', () => {
    const store = createGalaxyStore();
    store.dispatch(documentOpened({ ...a, look: { ...a.look, model: 'field' } }));
    const on = {
      dustViewIntensity: 1,
      ismMapViewIntensity: 1,
      orientationViewIntensity: 1,
      ismMapSeedingViewWeight: 1,
    };
    store.dispatch(debugPatched(on));
    store.dispatch(lookModelSet('map'));
    expect(renderForEngine(store.getState())).toMatchObject({
      dustViewIntensity: 0,
      ismMapViewIntensity: 0,
      orientationViewIntensity: 0,
      ismMapSeedingViewWeight: 0,
    });
    store.dispatch(lookModelSet('field'));
    expect(renderForEngine(store.getState())).toMatchObject(on);
  });

  it('opens a downloaded file as it was', async () => {
    const source = { kind: 'typical', from: 'a test' };
    const sources = Object.fromEntries(
      galaxyValueNames(barredGalaxy).map((name) => [name, source]),
    ) as typeof barredGalaxy.sources;
    const json = serializeGalaxyDocument({
      ...b,
      galaxy: { ...b.galaxy, sources },
    });
    const store = createGalaxyStore();
    const packed = await packGalaxyMaps(barredGalaxy.maps);
    openGalaxyDocument(await parseGalaxyDocument(json, packed), store.dispatch);
    expect(store.getState().document.look).toEqual(b.look);
    expect(store.getState().document.galaxy!.now.maps).toEqual(barredGalaxy.maps);
  });

  it('leaves the arms as they were on an edit of anything else', () => {
    const store = createGalaxyStore();
    store.dispatch(documentOpened(a));
    const { arms, maps } = store.getState().document.galaxy!.now;
    const thicker = GALAXY_MEASURES['dust.height'].write!(
      store.getState().document.galaxy!.now,
      0.3,
    );
    store.dispatch(galaxyEdited({ galaxy: thicker, step: 'dust' }));
    expect(store.getState().document.galaxy!.now.arms).toBe(arms);
    expect(store.getState().document.galaxy!.now.maps.curves).toBe(maps.curves);
  });

  it('puts back only the values a reset names', () => {
    const bigger = GALAXY_MEASURES['bulge.radius'].write!(barredGalaxy, 1);
    const both = GALAXY_MEASURES['disc.height'].write!(bigger, 0.5);
    const reset = withLoadedValues(both, barredGalaxy, ['bulge.radius']);
    expect(changedValues(barredGalaxy, reset)).toEqual(['disc.height']);
    expect(reset.sources['bulge.radius']).toBe(barredGalaxy.sources['bulge.radius']);
  });
});
