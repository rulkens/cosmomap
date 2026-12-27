import type { ReactNode } from 'react';
import styles from './Readout.module.css';

export type ReadoutProps = {
  readonly title: string;
  readonly rows: readonly (readonly [name: string, value: string])[];
  /** The number the rows explain, set apart under them. */
  readonly total?: readonly [name: string, value: string];
};

/** Readout — live numbers in two columns, so the one that moved is found by its place. */
function Readout({ title, rows, total }: ReadoutProps): ReactNode {
  return (
    <div className={styles.root}>
      <div className={styles.title}>{title}</div>
      <dl className={styles.list}>
        {rows.map(([name, value]) => (
          <div key={name} className={styles.row}>
            <dt>{name}</dt>
            <dd>{value}</dd>
          </div>
        ))}
        {total && (
          <div className={styles.total}>
            <dt>{total[0]}</dt>
            <dd>{total[1]}</dd>
          </div>
        )}
      </dl>
    </div>
  );
}

export default Readout;
