import type { ClaimTimestampWrites } from '../../../../@types/gpu/timing/ClaimTimestampWrites';
import type { GalaxyView } from '../@types/GalaxyView';

/**
 * One compute timing slot bracketing every pass of one encode: the first pass to ask writes the
 * begin tick, the last the end tick, a single pass both. The claim is lazy and made once, at the
 * first ask, since claiming marks the slot live (`ClaimTimestampWrites`). The compute and render
 * descriptors are structurally one shape, so no cast is needed.
 */
export function spanTimestampWrites(
  claim: ClaimTimestampWrites,
): NonNullable<GalaxyView['timestampWrites']> {
  // null: not asked yet; undefined: claimed, but timing is off; else the slot's writes.
  let claimed: GPUComputePassTimestampWrites | undefined | null = null;
  return (_pass, isLast) => {
    const first = claimed === null;
    if (claimed === null) claimed = claim().timestampWrites;
    if (claimed === undefined) return undefined;
    if (!first && !isLast) return undefined;
    return {
      querySet: claimed.querySet,
      ...(first ? { beginningOfPassWriteIndex: claimed.beginningOfPassWriteIndex } : {}),
      ...(isLast ? { endOfPassWriteIndex: claimed.endOfPassWriteIndex } : {}),
    };
  };
}
