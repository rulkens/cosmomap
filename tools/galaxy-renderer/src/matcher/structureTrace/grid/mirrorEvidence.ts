import type { TraceEvidenceGrid } from '../../../../@types/matcher/TraceEvidenceGrid';
import { mirrorColumns } from '../filter/mirrorColumns';

/** The evidence of the mirrored disc; mirroring also negates the tangent's sine. */
export function mirrorEvidence({ arm, spur, cos2, sin2 }: TraceEvidenceGrid): TraceEvidenceGrid {
  return {
    arm: mirrorColumns(arm),
    spur: mirrorColumns(spur),
    cos2: mirrorColumns(cos2),
    sin2: mirrorColumns(sin2).map((v) => -v),
  };
}
