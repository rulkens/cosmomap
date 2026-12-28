import { useEffect, useState, type ReactNode } from 'react';
import cx from 'classnames';
import type { LoadProgressState } from '../../@types/loading/LoadProgressState';
import styles from './LoadingBar.module.css';

/** Props for LoadingBar.  Matches the engine slice's `LoadProgressState` (dispatched via `engineLoadProgressChanged`). */
export type LoadingBarProps = {
  /**
   * Aggregated download-progress snapshot from the engine's aggregator.
   * `null` when no fetches are in flight — triggers the fade-out.
   */
  progress: LoadProgressState | null;
};

/**
 * The download-progress strip at the top edge, above every overlay. A `totalBytes` of 0 (no
 * `Content-Length`) shows a sliding blob instead of a fraction.
 */
export function LoadingBar({ progress }: LoadingBarProps): ReactNode {
  // Internal "visible" state lags behind `progress === null` by the CSS
  // fade-out duration so the opacity transition has time to play.  Without
  // this lag, removing the element from the DOM the moment progress becomes
  // null would cancel the transition mid-way and the bar would just blink
  // off.
  const [visible, setVisible] = useState<boolean>(progress !== null);

  useEffect(() => {
    if (progress !== null) {
      // New load started or progress updated — show the bar immediately.
      setVisible(true);
      return;
    }
    // Load finished — schedule the unmount after the CSS fade duration.
    // 220 ms = the CSS `--duration-base` (200 ms) plus a 20 ms safety
    // margin so the transition definitely completes before unmount.
    const timeout = setTimeout(() => setVisible(false), 220);
    return () => clearTimeout(timeout);
  }, [progress]);

  if (!visible) return null;

  // Indeterminate when the aggregator hasn't seen any non-zero totals
  // yet — typically the brief window between `start` (which fires with
  // total=0 if Content-Length is missing) and the first chunk arriving
  // with a known size.  Also covers the case where the server simply
  // never reports a total.
  const indeterminate = !progress || progress.totalBytes === 0;

  // Fraction of bytes received.  Clamped at 1 so the bar can't visually
  // overshoot — a misbehaving server sending more bytes than its
  // advertised Content-Length would otherwise wedge the fill past 100 %.
  const fraction =
    progress && progress.totalBytes > 0
      ? Math.min(1, progress.loadedBytes / progress.totalBytes)
      : 0;

  return (
    <div
      className={cx(styles.track, progress === null && styles.trackHidden)}
      role="progressbar"
      aria-label="Loading galaxy data"
      // Screen readers get the determinate fraction when known; absent
      // for indeterminate (per ARIA, omitting aria-valuenow on a
      // progressbar is the indeterminate signal).
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={indeterminate ? undefined : Math.round(fraction * 100)}
    >
      {indeterminate ? (
        <div className={cx(styles.fill, styles.indeterminate)} />
      ) : (
        <div className={styles.fill} style={{ width: `${fraction * 100}%` }} />
      )}
    </div>
  );
}
