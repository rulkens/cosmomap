/**
 * SliderGroup — a small-caps divider header splitting a section body's flat
 * slider list into named clusters (`IsmMapSection`'s FLUID panel is the
 * original: Simulation / Disc & rotation / Gas supply / …). Plain
 * composition, no fold — every slider stays mounted.
 */
import type { ReactNode } from 'react';
import styles from './SliderGroup.module.css';

export type SliderGroupProps = {
  readonly title: string;
  readonly children: ReactNode;
  /** Adds a reset button to the header, for a group that can go back to its starting values. */
  readonly onReset?: () => void;
};

function SliderGroup({ title, children, onReset }: SliderGroupProps): ReactNode {
  return (
    <div className={styles.root}>
      <div className={styles.header}>
        {title}
        {onReset && (
          <button
            type="button"
            className={styles.reset}
            onClick={onReset}
            aria-label={`Reset ${title}`}
            title={`Reset ${title}`}
          >
            ⟲
          </button>
        )}
      </div>
      {children}
    </div>
  );
}

export default SliderGroup;
