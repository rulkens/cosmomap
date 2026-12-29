import type { ReactNode } from 'react';
import cx from 'classnames';
import type { ScaleInfo } from '../../@types/engine/ScaleInfo';
import styles from './ScaleBracket.module.css';

export type ScaleBracketProps = {
  readonly scale: ScaleInfo;
  readonly visible: boolean;
  /** Something else stands in the corner for now: faded out, as when nothing changes. */
  readonly yielding: boolean;
};

/**
 * The phone's scale legend: a bare bracket and label with no box, shown only while the scale is
 * changing. Bottom-left above the bottom stack (BottomStack supplies the offsets); takes no touches.
 */
function ScaleBracket({ scale, visible, yielding }: ScaleBracketProps): ReactNode {
  return (
    <div className={cx(styles.root, visible && !yielding && styles.visible)} aria-hidden={!visible}>
      <span className={styles.label}>{scale.label}</span>
      <span className={styles.bracket} style={{ width: scale.widthPx + 'px' }} />
    </div>
  );
}

export default ScaleBracket;
