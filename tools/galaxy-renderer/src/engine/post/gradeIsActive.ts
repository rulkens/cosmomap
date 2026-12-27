/**
 * gradeIsActive — is the display-space trailer doing anything? At its identity
 * defaults it is not, and the whole pass is skipped: the composite goes
 * straight to the destination, with no LDR intermediate.
 */
import type { GradeUniformsInput } from './packGradeUniforms';

export function gradeIsActive({ contrast, vignette, gammaEncode }: GradeUniformsInput): boolean {
  return contrast !== 1 || vignette !== 0 || gammaEncode;
}
