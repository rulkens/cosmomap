/** Risk: a shared link shows another galaxy than the one edited, or wrecks one whose file moved on. */
import { packGalaxyMaps } from '../../../../../src/layers/milkyWay/document/utils/maps/packGalaxyMaps';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { GalaxyArmCurve } from '../../../../../src/@types/galaxy/GalaxyArmCurve';
import type { Galaxy } from '../../../../../src/layers/milkyWay/@types/galaxy/Galaxy';
import { DEFAULT_GALAXY_LOOK } from '../../../../../src/layers/milkyWay/document/data/defaultGalaxyLook.constants';
import { GALAXY_MEASURES } from '../../../../../src/layers/milkyWay/document/data/galaxyMeasures.constants';
import { joinCurves } from '../../../../../src/utils/galaxy/structure/curves/joinCurves';
import { splitCurve } from '../../../../../src/utils/galaxy/structure/curves/splitCurve';
import { drawingOfGalaxy } from '../../../../../tools/galaxy-renderer/src/structure/drawingOfGalaxy';
import { galaxyAfter } from '../../../../../tools/galaxy-renderer/src/structure/galaxyAfter';
import { withCentrePart } from '../../../../../src/layers/milkyWay/document/utils/centre/withCentrePart';
import { galaxyValueNames } from '../../../../../src/layers/milkyWay/document/utils/galaxyValueNames';
import { serializeGalaxyDocument } from '../../../../../src/layers/milkyWay/document/utils/serializeGalaxyDocument';
import { moveCurvePoint } from '../../../../../tools/galaxy-editor/curves/moveCurvePoint';
import { removeCurve } from '../../../../../src/utils/galaxy/structure/curves/removeCurve';
import { composeViewLink } from '../../../../../tools/galaxy-renderer/src/link/composeViewLink';
import { contentHash } from '../../../../../tools/galaxy-renderer/src/link/contentHash';
import { documentWireOf } from '../../../../../tools/galaxy-renderer/src/link/documentWireOf';
import { openViewLink } from '../../../../../tools/galaxy-renderer/src/link/openViewLink';
import { DEFAULT_DEBUG_STATE } from '../../../../../tools/galaxy-renderer/src/data/defaultDebugState';
import { DEFAULT_EXTRAS_STATE } from '../../../../../tools/galaxy-renderer/src/data/defaultExtrasState';
import { galaxyEdited } from '../../../../../tools/galaxy-renderer/src/state/slices/documentSlice';
import { createGalaxyStore } from '../../../../../tools/galaxy-renderer/src/state/createStore';
import { viewStateOf } from '../../../../../tools/galaxy-renderer/src/state/document/viewStateOf';
import { barredGalaxy } from '../../../../layers/milkyWay/document/barredGalaxy';

const URL_OF = '/@fs/repo/documents/barred.json';
const [one, two] = barredGalaxy.arms as [GalaxyArmCurve, GalaxyArmCurve];
const spur: GalaxyArmCurve = {
  ...one,
  id: 'spur-1',
  kind: 'spur',
  parent: 'arm-1',
  nodes: [one.nodes[15]!, { ...one.nodes[16]!, radius: one.nodes[16]!.radius * 1.2 }],
};
const arms = [one, two, spur];
const stored: Galaxy = {
  ...barredGalaxy,
  bar: { ...barredGalaxy.bar, light: 0, blobs: [] },
  arms,
  maps: { ...barredGalaxy.maps, curves: arms },
  sources: Object.fromEntries(
    galaxyValueNames(barredGalaxy).map((name) => [name, { kind: 'typical', from: 'a test' }]),
  ) as Galaxy['sources'],
};
const FILE = serializeGalaxyDocument({ version: 7, galaxy: stored, look: DEFAULT_GALAXY_LOOK });

async function open(link: string, file = FILE) {
  const packed = await packGalaxyMaps(stored.maps);
  vi.stubGlobal('fetch', async (url: string) =>
    url.endsWith('.maps.bin') ? new Response(packed as BufferSource) : new Response(file),
  );
  const store = createGalaxyStore();
  await openViewLink(link, store);
  return store;
}

/** The link to `edit` of the opened file, its `set`, and what it reopens as. */
async function share(edit: (galaxy: Galaxy) => Galaxy) {
  const store = await open(`?preset=${URL_OF}`);
  const loaded = store.getState().ui.loaded!;
  const sent = edit(store.getState().document.galaxy!.now);
  const wire = (galaxy: Galaxy) =>
    documentWireOf({
      galaxy,
      look: loaded.look,
      view: viewStateOf(loaded),
      debug: DEFAULT_DEBUG_STATE,
      extras: DEFAULT_EXTRAS_STATE,
    });
  const link = composeViewLink({
    search: '',
    preset: URL_OF,
    presetHash: contentHash(FILE),
    base: wire(loaded.galaxy),
    current: wire(sent),
    camera: { az: 0, el: 0, dist: 1 },
    screen: { width: 1, height: 1, dpr: 1 },
    compare: false,
  });
  const set = JSON.parse(new URLSearchParams(link.split('#')[1]).get('set') ?? '{}');
  const got = (await open(link)).getState().document.galaxy!.now;
  return { link, sent, set, got, loaded: loaded.galaxy };
}

/** Curves to the link's four decimals. */
const places = (curves: readonly GalaxyArmCurve[]) =>
  curves.map((curve) => [curve.id, curve.parent, curve.nodes.length]);
const points = (curves: readonly GalaxyArmCurve[]) =>
  curves.flatMap((curve) => curve.nodes.flatMap((n) => [n.angle, n.radius, n.width, n.contrast]));
function expectCurves(got: readonly GalaxyArmCurve[], sent: readonly GalaxyArmCurve[]) {
  expect(places(got)).toEqual(places(sent));
  points(sent).forEach((value, i) => expect(points(got)[i]).toBeCloseTo(value, 3));
}

const drag = (galaxy: Galaxy): Galaxy => {
  const { angle, radius } = galaxy.arms[1]!.nodes[8]!;
  const to = { angle: angle + 0.2, radius: radius * 1.1 };
  return { ...galaxy, arms: moveCurvePoint(galaxy.arms, 'arm-2', 8, to) };
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('a link to edited arms', () => {
  it('holds only the dragged arm, and leaves the file’s other points exactly', async () => {
    const { sent, set, got, loaded } = await share(drag);
    expect(Object.keys(set.a)).toEqual(['arm-2']);
    expect(set.m).toBeUndefined();
    expect(set.ah).toMatch(/^[0-9a-f]{8}$/);
    expectCurves(got.arms, sent.arms);
    expect(got.arms[0]).toEqual(loaded.arms[0]);
    expect(got.arms[1]!.nodes[2]).toEqual(loaded.arms[1]!.nodes[2]);
  });

  it('leaves an unmoved point exactly in place when its width changed', async () => {
    const { got, loaded } = await share((g) => GALAXY_MEASURES['arms.width'].write!(drag(g), 2));
    const [now, was] = [got.arms[1]!.nodes[2]!, loaded.arms[1]!.nodes[2]!];
    expect([now.angle, now.radius]).toEqual([was.angle, was.radius]);
    expect(now.width).not.toBeCloseTo(was.width, 3);
  });

  it('writes an edit with the very numbers its link opens to', async () => {
    const written = async (g: Galaxy) => {
      const store = await open(`?preset=${URL_OF}`);
      const edited = GALAXY_MEASURES['arms.pitch'].write!(drag(g), 23.456789);
      store.dispatch(galaxyEdited({ galaxy: edited, step: 'test' }));
      return store.getState().document.galaxy!.now;
    };
    const live = await written((await open(`?preset=${URL_OF}`)).getState().document.galaxy!.now);
    const { got } = await share(() => live);
    expect(got.arms).toEqual(live.arms);
    expect(got.maps.curves).toEqual(live.maps.curves);
  });

  it('keeps a split, a deletion and the spur’s parent', async () => {
    const { sent, got } = await share((galaxy) => {
      const recut = { type: 'split', id: 'arm-1', node: 10, outer: 'arm-3' } as const;
      const arms = splitCurve(galaxy.arms, 'arm-1', 10, recut.outer);
      const cut = galaxyAfter(galaxy, { ...drawingOfGalaxy(galaxy), arms }, recut);
      return { ...cut, arms: removeCurve(cut.arms, 'arm-2') };
    });
    expectCurves(got.arms, sent.arms);
    expectCurves(got.maps.curves, sent.maps.curves);
  });

  /** `keep` and `other` joined as the editor does it. */
  const join = (galaxy: Galaxy, keep: string, other: string): Galaxy => {
    const drawing = { ...drawingOfGalaxy(galaxy), arms: joinCurves(galaxy.arms, keep, other) };
    return galaxyAfter(galaxy, drawing, { type: 'join', keep, other });
  };

  it('a join survives a link', async () => {
    const { sent, got } = await share((galaxy) => join(galaxy, 'arm-1', 'arm-2'));
    expectCurves(got.arms, sent.arms);
    expectCurves(got.maps.curves, sent.maps.curves);
    expect(got.maps.curves.map((c) => c.id)).not.toContain('arm-2');
  });

  it('a copy that borrowed the joined arm still opens', async () => {
    const copy: GalaxyArmCurve = { ...two, id: 'arm-9', look: 'arm-2' };
    const { sent, got } = await share((galaxy) =>
      join({ ...galaxy, arms: [...galaxy.arms, copy] }, 'arm-1', 'arm-2'),
    );
    expect(sent.arms.find((c) => c.id === 'arm-9')!.look).toBe('arm-1');
    expectCurves(got.arms, sent.arms);
  });

  it('keeps a split of a joined curve', async () => {
    const { sent, got } = await share((galaxy) => {
      const joined = join(galaxy, 'arm-1', 'arm-2');
      const recut = { type: 'split', id: 'arm-1', node: 10, outer: 'arm-3' } as const;
      const arms = splitCurve(joined.arms, 'arm-1', 10, recut.outer);
      return galaxyAfter(joined, { ...drawingOfGalaxy(joined), arms }, recut);
    });
    expectCurves(got.arms, sent.arms);
    expectCurves(got.maps.curves, sent.maps.curves);
  });

  it('keeps a bar added to a galaxy that had none', async () => {
    const { set, sent, got } = await share((galaxy) => withCentrePart(galaxy, 'bar'));
    expect(set.ah).toBeUndefined();
    expect(got.bar.blobs).toEqual(sent.bar.blobs);
    expect(got.bar.light).toBeCloseTo(sent.bar.light, 9);
  });

  it('carries an arm slider', async () => {
    const { sent, got } = await share((g) => GALAXY_MEASURES['arms.width'].write!(g, 2));
    expectCurves(got.arms, sent.arms);
  });

  /** `link` opened over the file as rebuilt from `galaxy`. */
  const reopen = async (link: string, galaxy: Galaxy) => {
    const rebuilt = serializeGalaxyDocument({ version: 7, galaxy, look: DEFAULT_GALAXY_LOOK });
    expect(contentHash(rebuilt)).not.toBe(contentHash(FILE));
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const store = await open(link, rebuilt);
    return { got: store.getState().document.galaxy!.now, warned: warn.mock.calls.join() };
  };
  const otherMaps: Galaxy = { ...stored, dust: { ...stored.dust, meanAv: 0.9 } };
  const otherArms: Galaxy = {
    ...stored,
    arms: moveCurvePoint(stored.arms, 'arm-1', 4, { angle: 0.9, radius: 0.3 }),
  };

  it('applies the edits over a file rebuilt with the same arms', async () => {
    const { link, sent } = await share(drag);
    const { got, warned } = await reopen(link, otherMaps);
    expectCurves(got.arms, sent.arms);
    expect(warned).not.toContain('arm edits were left out');
  });

  it('leaves the arms as the file has them, with a warning, when its arms have changed', async () => {
    const { link } = await share(drag);
    const { got, warned } = await reopen(link, otherArms);
    expect(got.arms).toEqual(otherArms.arms);
    expect(warned).toContain('arm edits were left out');
  });

  it('goes by the whole file for a link that names no arms’ hash', async () => {
    const { link } = await share(drag);
    const [query, fragment] = link.split('#') as [string, string];
    const { ah: _, ...set } = JSON.parse(new URLSearchParams(fragment).get('set')!);
    const old = `${query}#${new URLSearchParams({ set: JSON.stringify(set) })}`;
    const { got, warned } = await reopen(old, otherMaps);
    expect(got.arms).toEqual(stored.arms);
    expect(warned).toContain('arm edits were left out');
  });

  it('keeps the file’s arms, with a warning, when the link’s arms are not arms', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const set = JSON.stringify({ a: { 'arm-9': { nodes: '1 0.5 0.1 1' } } });
    const store = await open(`?preset=${URL_OF}#${new URLSearchParams({ set })}`);
    expect(store.getState().document.galaxy!.now.arms.map((c) => c.id)).toEqual(
      arms.map((c) => c.id),
    );
    expect(warn.mock.calls.join()).toContain('a (');
  });
});
