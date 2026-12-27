import type { GalaxyCurve } from '../../../../src/@types/galaxy/GalaxyCurve';
import type { StructureOrigin } from './StructureOrigin';

/** A traced curve in disc coordinates (radius 1 = the guide's outer radius) and who drew it. */
export type StructureCurve = GalaxyCurve & {
  readonly origin: StructureOrigin;
};
