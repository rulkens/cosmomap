import { toStructureSearchEntry } from './toStructureSearchEntry';
import { callbackIterable } from '../../../../utils/async/callbackIterable';
import type { LayerSearchEntry } from '../../../../@types/engine/layer/LayerSearchEntry';
import type { StructureInfo } from '../../../../@types/data/structure/StructureInfo';
import type { StructureRuntime } from '../../@types/StructureRuntime';

/**
 * One palette row per stored structure, re-yielded when the store's groups
 * change: the anchors from boot, plus the bulk catalog while it is loaded.
 */
export function structureSearch(
  runtime: StructureRuntime,
): AsyncIterable<readonly LayerSearchEntry[]> {
  return callbackIterable<readonly LayerSearchEntry[]>((emit) => {
    let reported: readonly StructureInfo[] | null = null;
    const report = (): void => {
      // The store builds a new list only when a group is set or cleared.
      const stored = runtime.store.all();
      if (stored === reported) return;
      reported = stored;
      emit(stored.map(toStructureSearchEntry));
    };
    // `wireStructureProjection` subscribed in `create`, ahead of this, so the store is current.
    const unsubscribe = runtime.slot.subscribe(report);
    report();
    return unsubscribe;
  });
}
