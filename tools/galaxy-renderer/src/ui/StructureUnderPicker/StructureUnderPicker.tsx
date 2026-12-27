import type { ReactNode } from 'react';
import ToolButton from '../../../../../packages/shared/src/components/common/ToolButton/ToolButton';
import DustIcon from '../../../../../packages/shared/src/components/icons/DustIcon/DustIcon';
import StarClusterIcon from '../../../../../packages/shared/src/components/icons/StarClusterIcon/StarClusterIcon';
import SparkleIcon from '../../../../../src/components/icons/SparkleIcon/SparkleIcon';
import SpiralIcon from '../../../../../src/components/icons/SpiralIcon/SpiralIcon';
import { useAppDispatch, useAppSelector } from '../../state/hooks';
import { structureUnderSet } from '../../state/slices/uiSlice';
import styles from './StructureUnderPicker.module.css';

const UNDER = [
  { under: 'galaxy', label: 'Galaxy', Glyph: SpiralIcon },
  { under: 'dust', label: 'Dust map', Glyph: DustIcon },
  { under: 'light', label: 'Light map', Glyph: SparkleIcon },
  { under: 'young', label: 'Young stars', Glyph: StarClusterIcon },
] as const;

/** What lies under the structure lines, and which line is which. */
function StructureUnderPicker(): ReactNode {
  const dispatch = useAppDispatch();
  const under = useAppSelector((state) => state.ui.structureUnder);

  return (
    <div className={styles.root}>
      <div className={styles.under} role="group" aria-label="Debug views">
        {UNDER.map(({ under: value, label, Glyph }) => (
          <ToolButton
            key={value}
            icon={<Glyph size={14} />}
            label={label}
            text={label}
            pressed={under === value}
            onClick={() => dispatch(structureUnderSet(value))}
          />
        ))}
      </div>
      <ul className={styles.legend}>
        <li data-kind="arm">Arm</li>
        <li data-kind="spur">Spur</li>
        <li data-kind="filament">Filament</li>
        <li data-kind="bar">Bar</li>
        <li data-kind="bulge">Bulge</li>
      </ul>
    </div>
  );
}

export default StructureUnderPicker;
