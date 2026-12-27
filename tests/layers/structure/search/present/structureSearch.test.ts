/**
 * structureSearch — the Layer's palette feed follows the store: anchors at boot, the bulk rows
 * once the catalog lands, and gone again on release. Production store, slot and projection; the
 * anchors and the fetch are mocked.
 */
import { describe, it, expect, vi } from 'vitest';
import { createStructureStore } from '../../../../../src/layers/structure/catalog/load/createStructureStore';
import { createStructureCatalogSlot } from '../../../../../src/layers/structure/catalog/load/structureCatalogSlot';
import { structureCatalogFetcher } from '../../../../../src/layers/structure/catalog/load/structureCatalogFetcher';
import { wireStructureProjection } from '../../../../../src/layers/structure/catalog/load/wireStructureProjection';
import { structureSearch } from '../../../../../src/layers/structure/search/present/structureSearch';
import type { StructureInfo } from '../../../../../src/@types/data/structure/StructureInfo';
import type { StructureRuntime } from '../../../../../src/layers/structure/@types/StructureRuntime';
import { fake } from '../../../../helpers/fake';

vi.mock('../../../../../src/layers/structure/catalog/load/buildStaticAnchorStructures', () => ({
  buildStaticAnchorStructures: vi.fn((): StructureInfo[] => [
    {
      type: 'structure',
      id: 'galaxy-cluster-virgo',
      name: 'Virgo Cluster',
      category: 'galaxy-cluster',
      worldPos: [0, 0, 0.02],
      physicalRadiusMpc: 2,
      featured: true,
    },
  ]),
}));

vi.mock('../../../../../src/layers/structure/catalog/load/structureCatalogFetcher', () => ({
  structureCatalogFetcher: vi.fn(),
}));

describe('structureSearch', () => {
  it('yields the anchors, then the bulk rows once ready, then drops them on release', async () => {
    vi.mocked(structureCatalogFetcher).mockResolvedValue({
      catalog: {
        count: 1,
        positions: new Float32Array([1, 2, 3]),
        physicalRadiusMpc: new Float32Array([1.5]),
        apparentRadiusMpc: new Float32Array([3]),
        significance: new Float32Array([10]),
        category: new Uint8Array([0]),
      },
      meta: [{ id: 'coma', names: ['Coma'], abell: 'A1656', description: '' }],
    } as never);
    const runtime = fake<StructureRuntime>({
      store: createStructureStore(),
      slot: createStructureCatalogSlot(),
    });
    wireStructureProjection(runtime, () => {});
    const feed = structureSearch(runtime)[Symbol.asyncIterator]();
    const nextIds = async () => (await feed.next()).value!.map((row: { id: string }) => row.id);

    expect(await nextIds()).toEqual(['galaxy-cluster-virgo']);

    await runtime.slot.load({});
    expect(await nextIds()).toEqual(['galaxy-cluster-virgo', 'galaxy-cluster-bulk-coma']);

    runtime.slot.release();
    expect(await nextIds()).toEqual(['galaxy-cluster-virgo']);
    await feed.return!();
  });
});
