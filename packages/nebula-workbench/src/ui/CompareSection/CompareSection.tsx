import type { ReactNode } from 'react';
import CollapsibleSection from '@cosmomap/shared/src/components/common/CollapsibleSection/CollapsibleSection';
import type { NebulaVolumeChoice } from '../../../@types/engine/NebulaVolumeChoice';
import { useFitError } from './hooks/useFitError';
import styles from './CompareSection.module.css';

export type CompareSectionProps = {
  readonly open: boolean;
  readonly onToggle: () => void;
  readonly id: string;
  readonly choice: NebulaVolumeChoice;
  /** Changes when a new draft lands. */
  readonly stamp: number;
};

function CompareSection({ open, onToggle, id, choice, stamp }: CompareSectionProps): ReactNode {
  const fitError = useFitError(id, choice, stamp);

  return (
    <CollapsibleSection title="COMPARE" open={open} onToggle={onToggle}>
      <div className={styles.caption}>
        Mean colour error of the {choice} bake from the Sun, before the tone curve.
      </div>
      {fitError ? (
        <dl className={styles.rows}>
          {Object.entries(fitError).map(([level, error]) => (
            <div key={level} className={styles.row}>
              <dt>Level {level}</dt>
              <dd>{(error * 100).toFixed(1)}%</dd>
            </div>
          ))}
        </dl>
      ) : (
        <div className={styles.caption}>No bake report.</div>
      )}
    </CollapsibleSection>
  );
}

export default CompareSection;
