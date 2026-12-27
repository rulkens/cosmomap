import type { ReactNode } from 'react';
import styles from './ControlsPanel.module.css';

export type ControlsPanelProps = {
  readonly widthPx: number;
  readonly children: ReactNode;
};

function ControlsPanel({ widthPx, children }: ControlsPanelProps): ReactNode {
  return (
    <aside className={styles.root} style={{ width: widthPx }}>
      <div className={styles.scroll}>{children}</div>
    </aside>
  );
}

export default ControlsPanel;
