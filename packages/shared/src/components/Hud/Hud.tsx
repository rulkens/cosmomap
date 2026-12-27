/**
 * Hud — top-left title block + live telemetry badges.
 *
 * Purely presentational. `perf` and `badges` are engine telemetry the caller
 * keeps in local `useState`: routing them through the store would mean a Redux
 * dispatch twice a second for values nothing outside this pill reads.
 *
 * The badge leads with milliseconds, fps second: frame time moves linearly
 * with the work a change adds or removes, so it's the one to compare
 * between variants; fps is the same measurement through a reciprocal.
 */
import type { ReactNode } from 'react';
import cx from 'classnames';
import type { PerfReport } from '../../@types/engine/PerfReport';
import PassTimings from '../PassTimings/PassTimings';
import styles from './Hud.module.css';

export type HudProps = {
  readonly title: string;
  readonly perf: PerfReport;
  /** Scene facts after the frame-time pill, already formatted: "120k stars". */
  readonly badges: readonly string[];
};

const FRAME_MS_GOOD_THRESHOLD = 1000 / 55; // matches the spike's fps-good threshold (55 fps), in ms

function Hud({ title, perf, badges }: HudProps): ReactNode {
  // A zero frameMs means the median has no samples yet (first half-second);
  // treat that as good rather than flashing the warn colour on boot.
  const frameGood = perf.frameMs === 0 || perf.frameMs <= FRAME_MS_GOOD_THRESHOLD;
  return (
    <div className={styles.root}>
      <div className={styles.eyebrow}>COSMOMAP · WEBGPU</div>
      <div className={styles.title}>{title}</div>
      <div className={styles.badges}>
        <span className={cx(styles.fpsPill, frameGood ? styles.fpsGood : styles.fpsWarn)}>
          {perf.frameMs.toFixed(2)} ms · {Math.round(perf.fps)} fps
        </span>
        {badges.map((badge) => (
          <span key={badge} className={styles.badge}>
            {badge}
          </span>
        ))}
      </div>
      <PassTimings passes={perf.passes} enabled={perf.timingEnabled} />
    </div>
  );
}

export default Hud;
