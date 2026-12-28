import type { CrestField } from '../../../../@types/matcher/CrestField';
import type { GalaxyArmEvidence } from '../../../../@types/matcher/GalaxyArmEvidence';

export function crestField(evidence: GalaxyArmEvidence, heat: Float32Array): CrestField {
  const weighted = (plane: Float32Array): Float32Array => plane.map((v, i) => v * heat[i]!);
  return {
    width: evidence.width,
    height: evidence.height,
    heat,
    offsetX: weighted(evidence.offsetAzimuth),
    offsetY: weighted(evidence.offsetLnRadius),
    logWidth: weighted(evidence.logWidth),
    cos2: weighted(evidence.cos2),
    sin2: weighted(evidence.sin2),
    coverage: evidence.coverage,
  };
}
