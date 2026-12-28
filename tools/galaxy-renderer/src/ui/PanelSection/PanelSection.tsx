/**
 * PanelSection — the panel's one section header: fold, title, the section's own actions, copy, reset.
 * Open state is the caller's. A button may not hold another, so each sits beside the fold.
 */
import type { ReactNode } from 'react';
import cx from 'classnames';
import ChevronRightIcon from '../../../../../packages/shared/src/components/icons/ChevronRightIcon/ChevronRightIcon';
import CopyValuesButton from '../CopyValuesButton/CopyValuesButton';
import styles from './PanelSection.module.css';
import ResetButton from '../../../../../packages/shared/src/components/common/ResetButton/ResetButton';
import { resetLabel } from '../../utils/resetLabel';

export type PanelSectionProps = {
  readonly title: string;
  /** The subject's icon; the same thing wears the same one everywhere. */
  readonly icon: ReactNode;
  readonly open: boolean;
  readonly onToggle: () => void;
  readonly headerToggle?: boolean;
  readonly onHeaderToggleChange?: (value: boolean) => void;
  /**
   * This section's live values keyed by their own path in the store, so a value tuned by eye
   * reaches its default site. A transcription target, not something to dispatch.
   */
  readonly copyPayload?: Record<string, unknown>;
  readonly actions?: ReactNode;
  /** Puts the section's settings back; absent while none are off. */
  readonly onReset?: () => void;
  /** `nested` sits inside another section. */
  readonly variant?: 'nested';
  /** The section has no say right now: dimmed, folded shut, and its master toggle gone. */
  readonly inactive?: boolean;
  readonly children: ReactNode;
};

function PanelSection({
  title,
  icon,
  open,
  onToggle,
  headerToggle,
  onHeaderToggleChange,
  copyPayload,
  actions,
  onReset,
  variant,
  inactive = false,
  children,
}: PanelSectionProps): ReactNode {
  const shown = open && !inactive;
  const nested = variant === 'nested';
  return (
    <div className={nested ? styles.nested : styles.root}>
      <div
        className={cx(styles.header, nested && styles.nestedHeader, inactive && styles.inactive)}
      >
        <button
          type="button"
          className={styles.foldButton}
          onClick={onToggle}
          aria-expanded={shown}
          disabled={inactive}
        >
          <span className={styles.icon}>{icon}</span>
          <span className={styles.name}>
            <span className={styles.title}>{title}</span>
            <span className={cx(styles.chevron, shown && styles.chevronOpen)}>
              <ChevronRightIcon size={14} />
            </span>
          </span>
        </button>
        <div className={styles.actions} data-group>
          {!inactive && headerToggle !== undefined && onHeaderToggleChange && (
            <input
              type="checkbox"
              role="switch"
              className={styles.headerToggle}
              checked={headerToggle}
              onChange={(e) => onHeaderToggleChange(e.target.checked)}
              aria-label={`Toggle ${title}`}
            />
          )}
          {actions}
          {copyPayload && !inactive && (
            <CopyValuesButton label={`Copy ${title} values as JSON`} values={copyPayload} />
          )}
        </div>
        <ResetButton label={resetLabel(title)} onReset={onReset} />
      </div>
      {shown && <div className={styles.body}>{children}</div>}
    </div>
  );
}

export default PanelSection;
