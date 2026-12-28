/** Risk: a link to an edited document opens as the unedited one, or closes the document. */
import { packGalaxyMaps } from '../../../../../src/layers/milkyWay/document/utils/maps/packGalaxyMaps';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_GALAXY_LOOK } from '../../../../../src/layers/milkyWay/document/data/defaultGalaxyLook.constants';
import { GALAXY_MEASURES } from '../../../../../src/layers/milkyWay/document/data/galaxyMeasures.constants';
import { galaxyValueNames } from '../../../../../src/layers/milkyWay/document/utils/galaxyValueNames';
import { serializeGalaxyDocument } from '../../../../../src/layers/milkyWay/document/utils/serializeGalaxyDocument';
import { composeViewLink } from '../../../../../tools/galaxy-renderer/src/link/composeViewLink';
import { documentWireOf } from '../../../../../tools/galaxy-renderer/src/link/documentWireOf';
import { openViewLink } from '../../../../../tools/galaxy-renderer/src/link/openViewLink';
import { createGalaxyStore } from '../../../../../tools/galaxy-renderer/src/state/createStore';
import { DEFAULT_DEBUG_STATE } from '../../../../../tools/galaxy-renderer/src/data/defaultDebugState';
import { viewStateOf } from '../../../../../tools/galaxy-renderer/src/state/document/viewStateOf';
import {
  galaxyEdited,
  lookPatched,
} from '../../../../../tools/galaxy-renderer/src/state/slices/documentSlice';
import { barredGalaxy } from '../../../../layers/milkyWay/document/barredGalaxy';

const URL_OF = '/@fs/repo/documents/barred.json';
const stored = {
  ...barredGalaxy,
  sources: Object.fromEntries(
    galaxyValueNames(barredGalaxy).map((name) => [name, { kind: 'typical', from: 'a test' }]),
  ),
} as typeof barredGalaxy;
const FILE = serializeGalaxyDocument({
  version: 7,
  galaxy: stored,
  look: DEFAULT_GALAXY_LOOK,
});

afterEach(() => vi.unstubAllGlobals());

describe('a link to an open document', () => {
  it('carries the edited values and Map settings over the file', async () => {
    const packed = await packGalaxyMaps(stored.maps);
    vi.stubGlobal('fetch', async (url: string) =>
      url.endsWith('.maps.bin') ? new Response(packed as BufferSource) : new Response(FILE),
    );
    const store = createGalaxyStore();
    await openViewLink(`?preset=${URL_OF}`, store);
    const edited = GALAXY_MEASURES['dust.meanAv'].write!(stored, 1.5);
    const map = { ...DEFAULT_GALAXY_LOOK.map, dustDetail: 0.4 };
    store.dispatch(galaxyEdited({ galaxy: edited, step: 'dust' }));
    store.dispatch(lookPatched({ map }));
    const { document, view, debug, extras, ui } = store.getState();
    const loaded = ui.loaded!;
    const link = composeViewLink({
      search: '',
      preset: URL_OF,
      presetHash: null,
      base: documentWireOf({
        galaxy: loaded.galaxy,
        look: loaded.look,
        view: viewStateOf(loaded),
        debug: DEFAULT_DEBUG_STATE,
        extras,
      }),
      current: documentWireOf({
        galaxy: document.galaxy!.now,
        look: document.look,
        view,
        debug,
        extras,
      }),
      camera: { az: 0, el: 0, dist: 1 },
      screen: { width: 1, height: 1, dpr: 1 },
      compare: false,
    });

    const reopened = createGalaxyStore();
    await openViewLink(link, reopened);
    const after = reopened.getState().document;
    expect(after.galaxy!.now.dust.meanAv).toBe(1.5);
    expect(after.look.map).toEqual(map);
  });
});
