import { PARAM_SPEC, type GalaxyParamKey } from '../data/paramSpec';

/** A drawn value on its slider's grid and inside its range; a param without a slider is rounded. */
export function snapShapeParam(key: string, value: number): number {
  const spec = PARAM_SPEC[key as GalaxyParamKey];
  if (!spec) return Number(value.toFixed(3));
  const { min, max, step } = spec;
  return Number(Math.min(max, Math.max(min, Math.round(value / step) * step)).toFixed(3));
}
