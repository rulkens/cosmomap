import type { ReactNode } from 'react';
import CollapsibleSection from '@cosmomap/shared/src/components/common/CollapsibleSection/CollapsibleSection';
import ParamSlider from '@cosmomap/shared/src/components/common/ParamSlider/ParamSlider';
import type { Vec3 } from '@cosmomap/shared/src/@types/math/Vec3';
import { LIGHT_SLIDERS } from './data/lightSliders.constants';

export type LightSectionProps = {
  readonly open: boolean;
  readonly onToggle: () => void;
  readonly positionPc: Readonly<Vec3>;
  readonly onChange: (axis: number, value: number) => void;
};

function LightSection({ open, onToggle, positionPc, onChange }: LightSectionProps): ReactNode {
  return (
    <CollapsibleSection title="LIGHT" open={open} onToggle={onToggle} variant="nested">
      {LIGHT_SLIDERS.map(({ axis, label }) => (
        <ParamSlider
          key={axis}
          label={label}
          path={`recipe.light.positionPc.${axis}`}
          value={positionPc[axis]}
          min={-6}
          max={6}
          step={0.01}
          onChange={(value) => onChange(axis, value)}
        />
      ))}
    </CollapsibleSection>
  );
}

export default LightSection;
