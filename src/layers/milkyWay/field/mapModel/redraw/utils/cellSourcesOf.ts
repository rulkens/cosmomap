import type { ArmField } from '../@types/ArmField';
import type { CellSources } from '../@types/CellSources';
import type { CopySource } from '../@types/CopySource';
import type { OwnTexture } from '../@types/OwnTexture';
import type { RedrawCells } from '../@types/RedrawCells';
import type { armStripsOf } from './arms/armStripsOf';
import { CELL_SOURCES } from '../data/cellSources.constants';
import { REDRAW_STRIP } from '../data/redraw.constants';

/** `copiedFrom`'s answers over one grid, kept so that the maps sharing it ask once. */
export function cellSourcesOf(
  { x, z, nearest, turned }: RedrawCells,
  own: OwnTexture,
  target: ArmField,
  copiedFrom: (r: number, angle: number, out: CopySource[]) => number,
  stripFrom: ReturnType<typeof armStripsOf>,
): CellSources {
  const n = x.length;
  const from = new Int32Array(CELL_SOURCES * n);
  const weight = new Float32Array(CELL_SOURCES * n);
  const turn = new Float32Array(n);
  const asked = new Uint8Array(n);
  const out = Array.from({ length: 4 }, (): CopySource => ({ weight: 0, turn: 0, inward: 0 }));
  const ask = (cell: number): void => {
    if (asked[cell]) return;
    asked[cell] = 1;
    const [px, pz] = [x[cell]!, z[cell]!];
    const r = Math.sqrt(px * px + pz * pz);
    // On an arm the copy follows the arm; off one, the blocks; over its flank they trade.
    const strip =
      target.strength(px, pz) > 0
        ? stripFrom(target.curve(px, pz), target.arc(px, pz), px, pz)
        : null;
    // Past the donor's flanks there is no arm to copy, however wide the new one is.
    const far = strip ? Math.max(Math.abs(strip.offset), Math.abs(strip.across)) : Infinity;
    const t = Math.min(1, Math.max(0, (REDRAW_STRIP.off - far) / REDRAW_STRIP.over));
    const onArm = t * t * (3 - 2 * t);
    const first = CELL_SOURCES * cell;
    if (onArm > 0) {
      from[first + 4] = nearest(strip!.x, strip!.z);
      weight[first + 4] = onArm;
    }
    const count = onArm < 1 ? copiedFrom(r, Math.atan2(pz, px), out) : 0;
    let most = 0;
    for (let i = 0; i < count; i++) {
      const { turn: by, inward, weight: share } = out[i]!;
      let source = turned(cell, by);
      if (inward > 0) {
        const back = Math.abs(r - inward) / r;
        const [cos, sin] = [Math.cos(by) * back, Math.sin(by) * back];
        source = nearest(px * cos - pz * sin, px * sin + pz * cos);
      }
      from[first + i] = source;
      weight[first + i] = share * (1 - onArm);
      if (share > most) [most, turn[cell]] = [share, by];
    }
  };
  return { ask, from, weight, turn };
}
