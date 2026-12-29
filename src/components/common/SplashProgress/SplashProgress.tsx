import type { ReactNode } from 'react';
import cx from 'classnames';
import { formatMB } from '../../../utils/format/formatMB';
import type { LoadProgressState } from '../../../@types/loading/LoadProgressState';
import styles from './SplashProgress.module.css';

export type SplashProgressProps = {
  readonly progress: LoadProgressState | null | undefined;
  /**
   * The welcome screen's buttons share a phone's bottom edge: `waiting` stands the text where
   * they will be, `filled` leaves only the line under them.
   */
  readonly buttonRow?: 'waiting' | 'filled';
};

/**
 * The loading bar of the welcome screen and the arrival veil: a hairline along the bottom of the
 * window with the megabytes above it, or a sweep while the total is unknown.
 */
function SplashProgress({ progress, buttonRow }: SplashProgressProps): ReactNode {
  if (!progress) return null;
  const indeterminate = progress.totalBytes === 0;
  const fraction = indeterminate ? 0 : Math.min(1, progress.loadedBytes / progress.totalBytes);
  const pct = Math.round(fraction * 100);
  return (
    <div
      className={cx(styles.root, buttonRow && styles[buttonRow])}
      role="progressbar"
      aria-label="Loading galaxy data"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={indeterminate ? undefined : pct}
    >
      <div className={styles.text}>
        {indeterminate
          ? 'Loading…'
          : `Loading… ${formatMB(progress.loadedBytes)} / ${formatMB(progress.totalBytes)} MB`}
      </div>
      <div className={styles.line}>
        {indeterminate ? (
          <div className={styles.indeterminate} />
        ) : (
          <div className={styles.fill} style={{ width: `${pct}%` }} />
        )}
      </div>
    </div>
  );
}

export default SplashProgress;
