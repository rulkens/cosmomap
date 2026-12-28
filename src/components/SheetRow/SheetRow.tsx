import { useId, type ReactNode } from 'react';
import RowButton from '../RowButton/RowButton';
import SheetPage from './SheetPage/SheetPage';
import ChevronIcon from '../icons/ChevronIcon/ChevronIcon';
import type { RowProps } from '../../@types/ui/RowProps';
import styles from './SheetRow.module.css';

/** SheetRow: a phone row. The name always shows; its options are a page of their own. */
function SheetRow({ name, Icon, on, onClick, panel }: RowProps): ReactNode {
  const pageId = useId();
  return (
    <div className={styles.root}>
      <RowButton
        className={styles.main}
        name={name}
        Icon={Icon}
        on={on}
        onClick={onClick}
        popoverTarget={onClick ? undefined : pageId}
      />
      {panel &&
        (onClick ? (
          <button
            type="button"
            className={styles.arrow}
            aria-label={`${name} options`}
            popoverTarget={pageId}
          >
            <ChevronIcon size={16} />
          </button>
        ) : (
          <span className={styles.arrow} aria-hidden>
            <ChevronIcon size={16} />
          </span>
        ))}
      {panel && (
        <SheetPage id={pageId} title={name}>
          {panel}
        </SheetPage>
      )}
    </div>
  );
}

export default SheetRow;
