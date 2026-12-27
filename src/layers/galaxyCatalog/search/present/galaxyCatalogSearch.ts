import { buildAliasIndex } from '../../aliases/load/buildAliasIndex';
import { toFamousSearchEntry } from './toFamousSearchEntry';
import { callbackIterable } from '../../../../utils/async/callbackIterable';
import type { LayerSearchEntry } from '../../../../@types/engine/layer/LayerSearchEntry';
import type { FamousGalaxyMetaEntry } from '../../../../@types/loading/FamousGalaxyMetaEntry';
import type { GalaxyCatalogRuntime } from '../../@types/GalaxyCatalogRuntime';

/**
 * The palette rows: the famous galaxies, then an alias row per catalog
 * galaxy that has a name. Alias rows need `pgc_aliases.json`, which loads on the first palette
 * open, and are rebuilt whenever a catalog lands, is swapped or is released.
 */
export function galaxyCatalogSearch(
  runtime: GalaxyCatalogRuntime,
): AsyncIterable<readonly LayerSearchEntry[]> {
  return callbackIterable<readonly LayerSearchEntry[]>((emit) => {
    let meta: readonly FamousGalaxyMetaEntry[] | null = null;
    let catalogsVersion = -1;
    let famousRows: readonly LayerSearchEntry[] = [];
    let aliasRows: readonly LayerSearchEntry[] = [];

    const report = (): void => {
      const aliases = runtime.pgcAlias.committed();
      const famousChanged = runtime.famousMeta !== meta;
      const aliasesChanged = aliases !== null && runtime.catalogsVersion !== catalogsVersion;
      if (!famousChanged && !aliasesChanged) return;
      if (famousChanged) {
        meta = runtime.famousMeta;
        famousRows = meta.map(toFamousSearchEntry);
      }
      if (aliasesChanged) {
        catalogsVersion = runtime.catalogsVersion;
        aliasRows = buildAliasIndex({ records: runtime.records.values(), aliasMap: aliases.value });
      }
      emit([...famousRows, ...aliasRows]);
    };

    // Each slot's writer subscribed in `create`, ahead of this feed, so the runtime is current
    // when `report` reads it. Any state change may follow a commit or a release.
    const unsubscribes = [
      runtime.famousGalaxiesMeta.subscribe(report),
      runtime.pgcAlias.subscribe(report),
      ...[...runtime.points.values()].map((slot) => slot.subscribe(report)),
    ];
    // The first, empty snapshot goes out at once: it takes the Layer's place in the row order
    // ahead of the slower feeds, which is the order equal scores keep.
    report();
    return () => {
      for (const unsubscribe of unsubscribes) unsubscribe();
    };
  });
}
