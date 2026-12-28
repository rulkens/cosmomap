/**
 * RailPanel: a native popover beside the button that opens it (its implicit anchor). The browser
 * does Esc, outside click, one open at a time and giving focus back.
 */

import type { ReactNode } from 'react';
import styles from './RailPanel.module.css';

export type RailPanelProps = {
  readonly id: string;
  readonly children: ReactNode;
};

function RailPanel({ id, children }: RailPanelProps): ReactNode {
  return (
    <div id={id} popover="auto" className={styles.root}>
      {children}
    </div>
  );
}

export default RailPanel;
