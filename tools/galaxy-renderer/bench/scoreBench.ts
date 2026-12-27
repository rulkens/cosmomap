import { statSync } from 'node:fs';
import type { DustDescriptor } from '../@types/matcher/DustDescriptor';
import type { DustScore } from '../@types/matcher/DustScore';
import type { DustScoreImage } from '../@types/matcher/DustScoreImage';
import type { DustScoreMode } from '../@types/matcher/DustScoreMode';
import type { GalaxyDustColumnMap } from '../../@types/galaxyStructure/GalaxyDustColumnMap';
import { loadColumnMap } from './utils/loadColumnMap';

/** Describing takes seconds under load, and one reference is scored against many candidates. */
const references = new Map<string, DustDescriptor>();

/**
 * The ONE place the bench calls the matcher's score. `candidate` is a linear column in the disc
 * plane; a tonemapped picture is not one. The matcher is loaded here, on first use, so a
 * half-saved edit to it fails a score and not the bench.
 */
export async function scoreBench(
  candidate: DustScoreImage | GalaxyDustColumnMap,
  refPath: string,
  mode: DustScoreMode,
): Promise<DustScore> {
  const [{ compareDustDescriptors }, { describeDustMap }, { dustColumnMapToScoreImage }] =
    await Promise.all([
      import('../src/matcher/dustScore/compareDustDescriptors'),
      import('../src/matcher/dustScore/describeDustMap'),
      import('../src/matcher/dustScore/dustColumnMapToScoreImage'),
    ]);
  const key = `${refPath} ${statSync(refPath).mtimeMs}`;
  let reference = references.get(key);
  if (!reference) {
    reference = describeDustMap(dustColumnMapToScoreImage(loadColumnMap(refPath)));
    references.set(key, reference);
  }
  const image = 'rings' in candidate ? dustColumnMapToScoreImage(candidate) : candidate;
  const described = describeDustMap(image, { minBand: reference.minBand });
  return compareDustDescriptors(reference, described, mode);
}
