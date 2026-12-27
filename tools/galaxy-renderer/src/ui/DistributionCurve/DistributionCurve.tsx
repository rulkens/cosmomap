/**
 * DistributionCurve — how common each value along a slider is, as a faint filled curve filling
 * the pill behind its text. Decoration: the words go in the slider's note.
 */
import type { ReactNode } from 'react';
import styles from './DistributionCurve.module.css';

export type DistributionCurveProps = {
  /** 0..1, evenly spaced along the slider. */
  readonly curve: readonly number[];
};

function DistributionCurve({ curve }: DistributionCurveProps): ReactNode {
  const points = curve.map((share, i) => `${i + 0.5},${1 - 0.8 * share}`).join(' ');
  const end = curve.length;
  return (
    <svg
      className={styles.root}
      viewBox={`0 0 ${end} 1`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <polygon
        className={styles.area}
        points={`0,1 0,${1 - 0.8 * curve[0]!} ${points} ${end},${1 - 0.8 * curve[end - 1]!} ${end},1`}
      />
    </svg>
  );
}

export default DistributionCurve;
