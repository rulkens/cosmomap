import type { ReactNode } from 'react';
import { useElapsedSeconds } from './hooks/useElapsedSeconds';
import styles from './BakeLog.module.css';

export type BakeLogProps = {
  readonly running: boolean;
  readonly startedAt: number;
  readonly line: string;
  readonly error: string | null;
};

function BakeLog({ running, startedAt, line, error }: BakeLogProps): ReactNode {
  const seconds = useElapsedSeconds(startedAt, running);

  if (error) {
    return (
      <div className={styles.root} role="alert">
        {error}
      </div>
    );
  }
  if (!running) return null;
  return (
    <div className={styles.root} role="status">
      <span className={styles.line}>{line || 'Starting…'}</span>
      <span>{seconds} s</span>
    </div>
  );
}

export default BakeLog;
