import type { MouseEvent, ReactNode } from 'react';
import Button from '@cosmomap/shared/src/components/common/Button/Button';
import CollapsibleSection from '@cosmomap/shared/src/components/common/CollapsibleSection/CollapsibleSection';
import ParamSlider from '@cosmomap/shared/src/components/common/ParamSlider/ParamSlider';
import type { NebulaLook } from '../../../../../src/@types/data/nebula/NebulaLook';
import { LOOK_SLIDERS } from './data/lookSliders.constants';
import styles from './LookSection.module.css';

export type LookSectionProps = {
  readonly open: boolean;
  readonly onToggle: () => void;
  readonly look: NebulaLook;
  readonly saved: NebulaLook;
  readonly justSaved: boolean;
  readonly error: string | null;
  readonly onChange: (patch: Partial<NebulaLook>) => void;
  readonly onSave: () => void;
};

function LookSection({
  open,
  onToggle,
  look,
  saved,
  justSaved,
  error,
  onChange,
  onSave,
}: LookSectionProps): ReactNode {
  const dirty = LOOK_SLIDERS.some(({ key }) => look[key] !== saved[key]);
  const reset = (event: MouseEvent, key: keyof NebulaLook): void => {
    // A double-click in the slider's typing box selects a word.
    if (event.target instanceof HTMLInputElement) return;
    onChange({ [key]: saved[key] });
  };

  return (
    <CollapsibleSection title="LOOK" open={open} onToggle={onToggle}>
      {LOOK_SLIDERS.map(({ key, label, info }) => (
        <div key={key} onDoubleClick={(event) => reset(event, key)}>
          <ParamSlider
            label={label}
            path={`look.edited.${key}`}
            info={[info, 'Double-click to reset to the saved value.'].filter(Boolean).join(' ')}
            value={look[key]}
            min={0}
            max={4}
            step={0.01}
            onChange={(value) => onChange({ [key]: value })}
          />
        </div>
      ))}
      <Button className={styles.save} variant="primary" disabled={!dirty} onClick={onSave}>
        {justSaved && !dirty ? 'Saved' : 'Save look'}
      </Button>
      {error && (
        <div className={styles.error} role="alert">
          {error}
        </div>
      )}
    </CollapsibleSection>
  );
}

export default LookSection;
