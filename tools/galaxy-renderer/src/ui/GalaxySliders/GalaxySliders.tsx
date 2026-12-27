import type { ReactNode } from 'react';
import type { GalaxySliderSpec } from '../../../@types/data/GalaxySliderSpec';
import ParamSlider from '../../../../../packages/shared/src/components/common/ParamSlider/ParamSlider';
import { decimalsForStep } from '../../../../../packages/shared/src/utils/math/decimalsForStep';
import { shapeHintOf } from '../../utils/shapeHintOf';
import { shapeValueText } from '../../utils/shapeValueText';
import DistributionCurve from '../DistributionCurve/DistributionCurve';
import { freshRng } from '../../data/freshRng';
import { paramPathOf } from '../../data/paramPathOf';
import { PARAM_SPEC } from '../../data/paramSpec';
import { patchGalaxyParam } from '../../data/patchGalaxyParam';
import { readGalaxyParam } from '../../data/readGalaxyParam';
import { nextEditStep } from '../../state/document/nextEditStep';
import { useAppDispatch } from '../../state/hooks';
import { galaxyParamsApplied } from '../../state/slices/documentSlice';
import { useGalaxyParams } from '../../state/useGalaxyParams';
import { useGalaxyParamRestore } from '../../state/useGalaxyParamRestore';

export type GalaxySlidersProps = {
  readonly specs: readonly GalaxySliderSpec[];
};

// A `<input type=range step=1>` can still emit fractional values for these.
const INTEGER_KEYS: ReadonlySet<string> = new Set(['armCount', 'globularCount', 'starCount']);

/** One `ParamSlider` per spec, each on the galaxy param it names. */
function GalaxySliders({ specs }: GalaxySlidersProps): ReactNode {
  const dispatch = useAppDispatch();
  const galaxy = useGalaxyParams();
  const restore = useGalaxyParamRestore();
  if (!galaxy) return null;

  return specs.map((spec) => {
    const entry = PARAM_SPEC[spec.key];
    if (!entry) throw new Error(`GalaxySliders: no PARAM_SPEC entry for '${spec.key}'`);
    const { seedKey } = spec;
    const value = readGalaxyParam(galaxy, spec.key) ?? 0;
    const hint = shapeHintOf(spec.key, value, entry, galaxy);
    const format = (v: number): string =>
      shapeValueText(
        spec.key,
        v,
        String(spec.format?.(v) ?? v.toFixed(decimalsForStep(entry.step))),
        galaxy,
      );
    return (
      <ParamSlider
        key={spec.key}
        label={spec.label}
        value={value}
        min={entry.min}
        max={entry.max}
        step={entry.step}
        format={format}
        displayed={spec.displayed}
        backdrop={hint && <DistributionCurve curve={hint.curve} />}
        note={hint?.note}
        onReset={restore([spec.key])}
        onChange={(v) => {
          const next = INTEGER_KEYS.has(spec.key) ? Math.round(v) : v;
          const patch = patchGalaxyParam(galaxy, spec.key, next);
          dispatch(galaxyParamsApplied({ patch, step: spec.key }));
        }}
        onReseed={
          seedKey &&
          (() => {
            const seed = (freshRng()() * 1e9) | 0;
            const patch = patchGalaxyParam(galaxy, seedKey, seed);
            dispatch(galaxyParamsApplied({ patch, step: nextEditStep(seedKey) }));
          })
        }
        info={spec.info}
        path={paramPathOf(spec.key)}
      />
    );
  });
}

export default GalaxySliders;
