import type { ReactNode } from 'react';
import CompactInfoTip from '../../../../../packages/shared/src/components/common/CompactInfoTip/CompactInfoTip';
import ResetButton from '../../../../../packages/shared/src/components/common/ResetButton/ResetButton';
import InfoIcon from '../../../../../packages/shared/src/components/icons/InfoIcon/InfoIcon';
import { resetLabel } from '../../utils/resetLabel';
import styles from './PanelGroup.module.css';

export type PanelGroupProps = {
  readonly title: string;
  readonly icon?: ReactNode;
  readonly info?: string;
  /** Puts the group back; absent while nothing in it is off. */
  readonly onReset?: () => void;
  readonly children: ReactNode;
};

/** PanelGroup — a named run of rows inside a section or the panel; it does not fold. */
function PanelGroup({ title, icon, info, onReset, children }: PanelGroupProps): ReactNode {
  return (
    <div className={styles.root}>
      <div className={styles.header}>
        {info ? (
          <span className={styles.info}>
            <CompactInfoTip label={<span className={styles.tip}>{info}</span>} align="start">
              <button type="button" className={styles.button} aria-label={`About ${title}`}>
                {icon ?? <InfoIcon size={14} />}
              </button>
            </CompactInfoTip>
          </span>
        ) : (
          icon && <span className={styles.icon}>{icon}</span>
        )}
        <span className={styles.title}>{title}</span>
        <ResetButton label={resetLabel(title)} onReset={onReset} />
      </div>
      {children}
    </div>
  );
}

export default PanelGroup;
