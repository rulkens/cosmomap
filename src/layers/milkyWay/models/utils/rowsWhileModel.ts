import type { RenderTargetSpec } from '../../../../@types/engine/frame/RenderTargetSpec';
import type { GalaxyModelName } from '../@types/GalaxyModelName';
import { selectGalaxyModelName } from '../../state/milkyWay/selectors';

/** A model's target rows, held only while it is the one that draws. */
export function rowsWhileModel(
  name: GalaxyModelName,
  rows: readonly RenderTargetSpec[],
): readonly RenderTargetSpec[] {
  return rows.map((row) => ({
    ...row,
    allocateWhen: (state) => selectGalaxyModelName(state.settings.milkyWay) === name,
  }));
}
