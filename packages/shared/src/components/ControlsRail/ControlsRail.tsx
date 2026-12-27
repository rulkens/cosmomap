import type { ReactNode } from 'react';
import styles from './ControlsRail.module.css';

export type ControlsRailProps = {
  readonly widthPx: number;
  readonly children: ReactNode;
};

/** A bench's full-height glass column of controls, docked right and scrolling on its own. */
function ControlsRail({ widthPx, children }: ControlsRailProps): ReactNode {
  return (
    <aside className={styles.root} style={{ width: widthPx }}>
      <div className={styles.scroll}>{children}</div>
    </aside>
  );
}

export default ControlsRail;
