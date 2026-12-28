/** RowSlot: a list item whose space opens and closes; closed, it is out of reach and of sight. */

import type { ReactNode } from 'react';
import styles from './RowSlot.module.css';

export type RowSlotProps = {
  readonly shown: boolean;
  readonly children: ReactNode;
};

function RowSlot({ shown, children }: RowSlotProps): ReactNode {
  return (
    <li className={styles.root} inert={!shown}>
      <div className={styles.clip}>{children}</div>
    </li>
  );
}

export default RowSlot;
