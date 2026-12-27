import type { ReactNode } from 'react';
import CollapsibleSection from '@cosmomap/shared/src/components/common/CollapsibleSection/CollapsibleSection';
import ParamSlider from '@cosmomap/shared/src/components/common/ParamSlider/ParamSlider';
import type { NebulaRecipe } from '../../../../../src/@types/data/nebula/NebulaRecipe';
import { DUST_SLIDERS } from './data/dustSliders.constants';

export type DustSectionProps = {
  readonly open: boolean;
  readonly onToggle: () => void;
  readonly dust: NebulaRecipe['dust'];
  readonly onChange: (patch: Partial<NebulaRecipe['dust']>) => void;
};

function DustSection({ open, onToggle, dust, onChange }: DustSectionProps): ReactNode {
  return (
    <CollapsibleSection title="DUST" open={open} onToggle={onToggle} variant="nested">
      {DUST_SLIDERS.map(({ key, label, min, max, step }) => (
        <ParamSlider
          key={key}
          label={label}
          path={`recipe.dust.${key}`}
          value={dust[key]}
          min={min}
          max={max}
          step={step}
          onChange={(value) => onChange({ [key]: value })}
        />
      ))}
    </CollapsibleSection>
  );
}

export default DustSection;
