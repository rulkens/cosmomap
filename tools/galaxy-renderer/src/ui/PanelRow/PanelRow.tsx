import type { ReactNode } from 'react';
import cx from 'classnames';
import InfoIcon from '../../../../../packages/shared/src/components/icons/InfoIcon/InfoIcon';
import CompactInfoTip from '../../../../../packages/shared/src/components/common/CompactInfoTip/CompactInfoTip';
import styles from './PanelRow.module.css';
import ResetButton from '../../../../../packages/shared/src/components/common/ResetButton/ResetButton';

export type PanelRowProps = {
  readonly label: string;
  /** What the setting does, in the tooltip of the row's info icon. */
  readonly info?: string;
  /** The whole row is the control: it answers the pointer and keeps its end off the edge. */
  readonly toggle?: boolean;
  readonly onReset?: () => void;
  readonly children: ReactNode;
};

/**
 * PanelRow — a named control on a slider's columns: info, then the label and what it names.
 * The label element makes the whole row the click target.
 */
function PanelRow({ label, info, toggle = false, onReset, children }: PanelRowProps): ReactNode {
  return (
    <div className={styles.root}>
      <span className={styles.infoSlot}>
        {info && (
          <CompactInfoTip label={info} align="start">
            <button type="button" className={styles.infoIcon} aria-label={`About ${label}`}>
              <InfoIcon size={14} />
            </button>
          </CompactInfoTip>
        )}
      </span>
      <label className={cx(styles.body, toggle ? styles.toggle : styles.plain)}>
        <span className={styles.label}>{label}</span>
        {children}
      </label>
      <ResetButton label={`Reset ${label.toLowerCase()}`} onReset={onReset} />
    </div>
  );
}

export default PanelRow;
