import type { ReactNode } from 'react';
import ResetIcon from '../../icons/ResetIcon/ResetIcon';
import ToolButton from '../ToolButton/ToolButton';
import styles from './ResetButton.module.css';

export type ResetButtonProps = {
  /** Says exactly what goes back. */
  readonly label: string;
  /** Absent while nothing is off what it would go back to. */
  readonly onReset?: () => void;
};

/**
 * ResetButton — the one way back, for a row, a section or a whole model. It sits in the panel
 * grid's action column, which is always reserved, so nothing moves when it shows.
 */
function ResetButton({ label, onReset }: ResetButtonProps): ReactNode {
  if (!onReset) return null;
  return (
    <span className={styles.root}>
      <ToolButton label={label} align="end" icon={<ResetIcon size={14} />} onClick={onReset} />
    </span>
  );
}

export default ResetButton;
