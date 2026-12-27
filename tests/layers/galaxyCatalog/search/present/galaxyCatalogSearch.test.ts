/**
 * galaxyCatalogSearch — one snapshot, famous rows then alias rows, re-yielded when the famous
 * sidecar, the alias sidecar or the catalogs change, and never twice for one change. Real slots,
 * so the order of `subscribe` against the writers is the production one.
 */
import { describe, it, expect } from 'vitest';

import { createAssetSlot } from '../../../../../packages/shared/src/services/loading/AssetSlot';
import { galaxyCatalogSearch } from '../../../../../src/layers/galaxyCatalog/search/present/galaxyCatalogSearch';
import { galaxyRecordsOver } from '../../../../support/galaxyRecordsOver';
import { makeGalaxyCatalog } from '../../../../fixtures/makeGalaxyCatalog';
import { fake } from '../../../../helpers/fake';
import type { GalaxyCatalog } from '../../../../../packages/shared/src/@types/data/galaxyCatalog/GalaxyCatalog';
import type { GalaxyCatalogId } from '../../../../../src/layers/galaxyCatalog/@types/GalaxyCatalogId';
import type { GalaxyCatalogRuntime } from '../../../../../src/layers/galaxyCatalog/@types/GalaxyCatalogRuntime';
import type { FamousGalaxyMetaEntry } from '../../../../../src/@types/loading/FamousGalaxyMetaEntry';
import type { LayerSearchEntry } from '../../../../../src/@types/engine/layer/LayerSearchEntry';

function setUp() {
  const catalogs = new Map<GalaxyCatalogId, GalaxyCatalog>();
  let version = 0;
  let famousMeta: readonly FamousGalaxyMetaEntry[] = [];
  // A point slot as `wireGalaxyCatalogSourceSlot` writes it: the map and version move in
  // `commit` and `onRelease`, ahead of the state the subscribers hear.
  const points = createAssetSlot<GalaxyCatalog, void>({
    name: 'points',
    fetch: async () => makeGalaxyCatalog(1, { objIDs: new BigUint64Array([nextPgc]) }),
    commit: async (cloud) => {
      catalogs.set('glade', cloud);
      version += 1;
    },
    onRelease: () => {
      catalogs.delete('glade');
      version += 1;
    },
  });
  let nextPgc = 100n;
  const pgcAlias = createAssetSlot<ReadonlyMap<bigint, readonly string[]>, void>({
    name: 'aliases',
    fetch: async () =>
      new Map([
        [100n, ['NGC 1']],
        [200n, ['NGC 2']],
      ]),
  });
  const famous = createAssetSlot<FamousGalaxyMetaEntry[], void>({
    name: 'famous',
    fetch: async () => [{ id: 'm31', names: ['M31'], description: 'Spiral.', type: 'Sb' }],
  });
  famous.subscribe((s) => {
    if (s.kind === 'ready') famousMeta = s.value;
  });

  const runtime = fake<GalaxyCatalogRuntime>({
    get records() {
      return galaxyRecordsOver(catalogs);
    },
    get catalogsVersion() {
      return version;
    },
    get famousMeta() {
      return famousMeta;
    },
    famousGalaxiesMeta: famous as never,
    pgcAlias: pgcAlias as never,
    points: new Map([['glade', points]]) as never,
  });

  const snapshots: (readonly LayerSearchEntry[])[] = [];
  const feed = galaxyCatalogSearch(runtime)[Symbol.asyncIterator]();
  const drain = async (): Promise<void> => {
    for (;;) snapshots.push((await feed.next()).value!);
  };
  void drain();
  const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
  const latest = () => snapshots.at(-1)!.map((row) => row.id);
  return {
    points,
    pgcAlias,
    famous,
    snapshots,
    settle,
    latest,
    swapTo: (pgc: bigint) => {
      nextPgc = pgc;
      return points.load();
    },
  };
}

describe('galaxyCatalogSearch', () => {
  it('starts with an empty snapshot and builds no alias row before the alias sidecar lands', async () => {
    const t = setUp();
    await t.points.load();
    await t.settle();
    expect(t.snapshots).toEqual([[]]);
  });

  it('lists famous rows ahead of alias rows, the sidecar arriving after the catalogs', async () => {
    const t = setUp();
    await t.points.load();
    await t.pgcAlias.load();
    await t.famous.load();
    await t.settle();
    expect(t.latest()).toEqual(['m31', 'pgc-100']);
    expect(t.snapshots).toHaveLength(3);
  });

  it('rebuilds once on a tier swap and drops the rows of a released catalog', async () => {
    const t = setUp();
    await t.pgcAlias.load();
    await t.points.load();
    await t.settle();
    expect(t.latest()).toEqual(['pgc-100']);
    const before = t.snapshots.length;

    await t.swapTo(200n);
    await t.settle();
    expect(t.latest()).toEqual(['pgc-200']);
    expect(t.snapshots).toHaveLength(before + 1);

    t.points.release();
    await t.settle();
    expect(t.latest()).toEqual([]);
  });
});
