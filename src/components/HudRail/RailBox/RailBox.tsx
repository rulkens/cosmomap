/** RailBox: the named glass surface around a group of rail rows. */

import type { ReactNode } from 'react';
import styles from './RailBox.module.css';

export type RailBoxProps = {
  readonly label: string;
  readonly children: ReactNode;
};

function RailBox({ label, children }: RailBoxProps): ReactNode {
  return (
    <section className={styles.root} aria-label={label}>
      {children}
    </section>
  );
}

export default RailBox;
