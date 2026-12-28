/**
 * SheetPage: one row's options as a page over the phone sheet, in from the right. A native popover:
 * the browser does the back gesture, Esc, a touch outside and giving focus back.
 */

import type { ReactNode } from 'react';
import ChevronIcon from '../../icons/ChevronIcon/ChevronIcon';
import styles from './SheetPage.module.css';

export type SheetPageProps = {
  readonly id: string;
  readonly title: string;
  readonly children: ReactNode;
};

function SheetPage({ id, title, children }: SheetPageProps): ReactNode {
  return (
    <div id={id} popover="auto" className={styles.root}>
      <button
        type="button"
        className={styles.back}
        aria-label={`Back from ${title}`}
        popoverTarget={id}
        popoverTargetAction="hide"
      >
        <ChevronIcon size={16} />
        {title}
      </button>
      <div className={styles.body}>{children}</div>
    </div>
  );
}

export default SheetPage;
