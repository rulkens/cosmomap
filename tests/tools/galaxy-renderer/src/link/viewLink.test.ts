import { afterEach, describe, expect, it, vi } from 'vitest';
import { packGalaxyMaps } from '../../../../../tools/galaxy-document/utils/maps/packGalaxyMaps';
import { contentHash } from '../../../../../tools/galaxy-renderer/src/link/contentHash';
import { composeViewLink } from '../../../../../tools/galaxy-renderer/src/link/composeViewLink';
import { openViewLink } from '../../../../../tools/galaxy-renderer/src/link/openViewLink';
import { parseViewParam } from '../../../../../tools/galaxy-renderer/src/engine/camera/utils/parseViewParam';
import { barredGalaxy } from '../../../../layers/milkyWay/document/barredGalaxy';
import { galaxyValueNames } from '../../../../../src/layers/milkyWay/document/utils/galaxyValueNames';
import { serializeGalaxyDocument } from '../../../../../tools/galaxy-document/utils/serializeGalaxyDocument';
import { DEFAULT_GALAXY_LOOK } from '../../../../../src/layers/milkyWay/document/data/defaultGalaxyLook.constants';
import { documentWireOf } from '../../../../../tools/galaxy-renderer/src/link/documentWireOf';
import { DEFAULT_DEBUG_STATE } from '../../../../../tools/galaxy-renderer/src/data/defaultDebugState';
import { DEFAULT_EXTRAS_STATE } from '../../../../../tools/galaxy-renderer/src/data/defaultExtrasState';
import { viewStateOf } from '../../../../../tools/galaxy-renderer/src/state/document/viewStateOf';
import {
  createGalaxyStore,
  type AppStore,
} from '../../../../../tools/galaxy-renderer/src/state/createStore';
import {
  fieldQualityPatched,
  galaxyParamsApplied,
  lookModelSet,
} from '../../../../../tools/galaxy-renderer/src/state/slices/documentSlice';
import { viewPatched } from '../../../../../tools/galaxy-renderer/src/state/slices/viewSlice';
import type { ViewPose } from '../../../../../tools/galaxy-renderer/@types/engine/ViewPose';

// The invention itself is `inventGalaxy`'s own; here only what was asked for matters.
vi.mock('../../../../../tools/galaxy-renderer/src/state/invent/inventGalaxyInWorker', () => ({
  inventGalaxyInWorker: async (hubbleType: string, seed: number) => {
    const galaxy = { ...barredGalaxy, hubbleType, seed };
    const source = { kind: 'typical', from: 'a test' };
    const names = galaxyValueNames(galaxy);
    return { ...galaxy, sources: Object.fromEntries(names.map((name) => [name, source])) };
  },
}));
vi.mock('../../../../../tools/galaxy-renderer/src/state/invent/loadGalaxyIrregulars', () => ({
  loadGalaxyIrregulars: async () => [],
}));

const FILE_URL = '/@fs/repo/documents/some galaxy.json';
const SOURCE = { kind: 'typical', from: 'a test' } as const;
const stored = {
  ...barredGalaxy,
  seed: 77,
  sources: Object.fromEntries(galaxyValueNames(barredGalaxy).map((name) => [name, SOURCE])),
} as typeof barredGalaxy;
const FILE = serializeGalaxyDocument({
  version: 7,
  galaxy: stored,
  look: DEFAULT_GALAXY_LOOK,
  view: { exposure: 1.7 },
});
const CAMERA: ViewPose = {
  az: 0.1 + 0.2,
  el: -0.0004469860712306233,
  dist: 31.000000000000004,
  target: [-1.1099497440659724e-16, 1 / 3, -0],
};
const SCREEN = { width: 1512, height: 857, dpr: 2 };

function link(store: AppStore, camera = CAMERA): string {
  const { view, debug, extras, ui, compare, document } = store.getState();
  const { preset, json, invented } = ui.linkSource!;
  const loaded = ui.loaded!;
  return composeViewLink({
    search: '?gpuTimings=',
    preset,
    invented,
    presetHash: preset && json ? contentHash(json) : null,
    base: documentWireOf({
      galaxy: loaded.galaxy,
      look: loaded.look,
      view: viewStateOf(loaded, document.look.model),
      debug: DEFAULT_DEBUG_STATE,
      extras: DEFAULT_EXTRAS_STATE,
    }),
    current: documentWireOf({
      galaxy: document.galaxy!.now,
      look: document.look,
      view,
      debug,
      extras,
    }),
    camera,
    screen: SCREEN,
    compare: compare.open,
  });
}

async function open(search: string): Promise<AppStore> {
  const packed = await packGalaxyMaps(stored.maps);
  vi.stubGlobal('fetch', async (url: string) => {
    if (url === FILE_URL) return new Response(FILE);
    if (url.endsWith('/barred.maps.bin')) return new Response(packed as BufferSource);
    return new Response('', { status: 404 });
  });
  const store = createGalaxyStore();
  await openViewLink(search, store);
  return store;
}

const settingsOf = (store: AppStore): unknown => {
  const { document, view, debug, extras } = store.getState();
  const { galaxy, look } = document;
  return JSON.parse(JSON.stringify({ galaxy: galaxy!.now, look, view, debug, extras }));
};

/** A link's galaxy sources say who changed a value, which the link itself does not carry. */
const unsourced = (settings: unknown): unknown => {
  const { galaxy, ...rest } = settings as { galaxy: { sources: unknown } };
  return { ...rest, galaxy: { ...galaxy, sources: undefined } };
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('view links', () => {
  it('carry only the differences and restore them, with a float-exact camera', async () => {
    const store = await open(`?preset=${FILE_URL}`);
    expect(link(store)).not.toContain('#');

    const patch = { shared: { armWinding: 0.123456789 } };
    store.dispatch(galaxyParamsApplied({ patch, step: 'arm' }));
    store.dispatch(viewPatched({ exposure: 2.5, gammaEncode: true }));
    store.dispatch(fieldQualityPatched({ cutFloor: 0.0017 }));
    const search = link(store);
    const [query, fragment] = search.split('#');
    const set = JSON.parse(new URLSearchParams(fragment).get('set')!);
    expect(Object.keys(set)).toEqual(['k', 'v']);
    expect(set.v).toEqual({ exposure: 2.5, gammaEncode: true });
    expect(search).toContain('gpuTimings&');
    // -0 is written as 0, the one difference `toEqual` would see.
    expect(parseViewParam(query!)).toEqual({ ...CAMERA, target: [CAMERA.target![0], 1 / 3, 0] });

    const restored = await open(search);
    expect(unsourced(settingsOf(restored))).toEqual(unsourced(settingsOf(store)));
    expect(link(restored)).toBe(search);
  });

  it("leaves the resets pointing at the file, not at the link's edits", async () => {
    const store = await open(`?preset=${FILE_URL}`);
    const { loaded } = store.getState().ui;
    store.dispatch(galaxyParamsApplied({ patch: { shared: { seed: 1234 } }, step: 'seed' }));
    const restored = await open(link(store));
    expect(restored.getState().document.galaxy!.now.seed).toBe(1234);
    expect(restored.getState().ui.loaded).toEqual(loaded);
  });

  it('carries a bloom set after a switch of model, though it is what the file opened with', async () => {
    const store = await open(`?preset=${FILE_URL}`);
    store.dispatch(lookModelSet('field'));
    expect(link(store)).not.toContain('bloom');
    store.dispatch(viewPatched({ bloom: 0.4, bloomThreshold: 6 }));
    const restored = await open(link(store));
    expect(restored.getState().view).toMatchObject({ bloom: 0.4, bloomThreshold: 6 });
  });

  it('opens a bare link on the start galaxy, and links to what it was made from', async () => {
    const store = await open('');
    expect(store.getState().document.galaxy!.now).toMatchObject({ hubbleType: 'Sb', seed: 7 });

    const search = link(store);
    expect(search).not.toContain('#');
    const restored = await open(search);
    expect(restored.getState().document).toEqual(store.getState().document);
    expect(link(restored)).toBe(search);
  });

  it('warns when the file has changed since the link was made', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const search = link(await open(`?preset=${FILE_URL}`));
    await open(search);
    expect(warn).not.toHaveBeenCalled();
    await open(search.replace(/h=\w+/, 'h=00000000'));
    expect(warn.mock.calls[0]![0]).toContain('has changed');
  });

  it('ignores unknown keys with one warning', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const set = encodeURIComponent(
      JSON.stringify({ v: { nope: 1, exposure: 2 }, g: { gone: 2 }, r: {} }),
    );
    const store = await open(`?#set=${set}`);
    expect(store.getState().view).not.toHaveProperty('nope');
    expect(store.getState().view.exposure).toBe(2);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]![0]).toContain('v.nope');
  });

  it('opens a link from before documents on its own type, radius, seed and arms', async () => {
    const shared = { radius: 0.8, seed: 176906442, armCount: 2 };
    const set = encodeURIComponent(JSON.stringify({ p: { shared } }));
    const { document } = (await open(`?#set=${set}`)).getState();
    expect(document.galaxy!.now).toMatchObject({ hubbleType: 'SBb', seed: 176906442 });
    expect(document.galaxy!.now.radiusKpc).toBeCloseTo(0.8 * (15 / 0.9));
    expect(document.look).toMatchObject({ model: 'field', recipe: { arms: { armCount: 2 } } });
  });

  it('opens a link from before the final picture on its defaults', async () => {
    const set = encodeURIComponent(JSON.stringify({ v: { exposure: 2 } }));
    const { view } = (await open(`?preset=${FILE_URL}#set=${set}`)).getState();
    expect(view).toMatchObject({ exposure: 2, whiteBalanceK: 5300, tint: 0, contrast: 1 });
  });

  it('refuses a look the parser would refuse, and keeps the one opened', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const set = encodeURIComponent(JSON.stringify({ k: { model: 'clay' } }));
    const store = await open(`?#set=${set}`);
    expect(store.getState().document.look.model).toBe('map');
  });

  it('opens the start galaxy for a file that cannot be fetched', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const missing = await open('?preset=/gone.json#set=%7B%7D');
    expect(missing.getState().document.galaxy!.now.seed).toBe(7);
  });

  it('never fails on a link it cannot read: the default galaxy, and what was wrong', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const set = (patch: unknown) => `?#set=${encodeURIComponent(JSON.stringify(patch))}`;
    const bad: [link: string, said: string][] = [
      ['?new=null', 'type'],
      ['?new={', 'JSON'],
      ['?new={"hubbleType":"Sb","seed":"x","draw":{}}', 'seed'],
      ['?preset=/gone.json', 'status 404'],
      ['?#set=nonsense', 'settings'],
      [set(null), 'settings'],
      [set({ v: { exposure: 'x' } }), 'v.exposure'],
      [set({ v: { exposure: null }, d: { fadeAnchor: 'moon' } }), 'v.exposure, d.fadeAnchor'],
      [set({ x: 'all' }), 'x'],
    ];
    for (const [search, said] of bad) {
      const store = await open(search);
      const { document, view, ui } = store.getState();
      expect(document.galaxy!.now.seed, search).toBe(7);
      expect(ui.openProblem, search).toContain(said);
      expect(view.exposure, search).toEqual(expect.any(Number));
    }
    vi.stubGlobal('fetch', async () => Promise.reject(new TypeError('Failed to fetch')));
    const offline = createGalaxyStore();
    await openViewLink(`?preset=${FILE_URL}`, offline);
    expect(offline.getState().ui.openProblem).toContain('Failed to fetch');
  });

  it('holds a number out of its slider to the slider', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const patch = { v: { exposure: 1e9 }, g: { radiusKpc: -4 }, x: { count: 1e7 } };
    const store = await open(`?#set=${encodeURIComponent(JSON.stringify(patch))}`);
    const { view, extras, document } = store.getState();
    expect([view.exposure, extras.count]).toEqual([4, 200]);
    expect(document.galaxy!.now.radiusKpc).toBeGreaterThan(0);
  });
});
