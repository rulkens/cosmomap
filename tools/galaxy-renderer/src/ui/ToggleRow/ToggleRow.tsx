/** ToggleRow — an on/off setting on the slider row's columns: the switch ends where a value does. */
import type { ReactNode } from 'react';
import PanelRow from '../PanelRow/PanelRow';
import styles from './ToggleRow.module.css';
import { useRestore } from '../../state/useRestore';

export type ToggleRowProps = {
  readonly label: string;
  readonly info: string;
  /** The store path the switch writes. */
  readonly path: string;
  readonly checked: boolean;
  readonly onChange: (checked: boolean) => void;
};

function ToggleRow({ label, info, path, checked, onChange }: ToggleRowProps): ReactNode {
  const onReset = useRestore([path]);
  return (
    <PanelRow label={label} info={info} toggle onReset={onReset}>
      <input
        type="checkbox"
        role="switch"
        className={styles.switch}
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
    </PanelRow>
  );
}

export default ToggleRow;
