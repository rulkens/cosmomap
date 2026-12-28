import type { MapDrawRenderer } from './MapDrawRenderer';
import type { DrawnArmsRenderer } from '../../../drawnArms/@types/DrawnArmsRenderer';
import type { DustNetRenderer } from '../../../dustNet/@types/DustNetRenderer';
import type { DustPatchesRenderer } from '../../../dustPatches/@types/DustPatchesRenderer';
import type { DustColumnRenderer } from '../../../ismMap/@types/DustColumnRenderer';

/** Every renderer only Map uses: made when Map is first asked for, destroyed when it is left. */
export type MapRig = {
  readonly draw: MapDrawRenderer;
  readonly column: DustColumnRenderer;
  readonly net: DustNetRenderer;
  readonly patches: DustPatchesRenderer;
  readonly painter: DrawnArmsRenderer;
};
