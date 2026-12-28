import { useId, type ReactNode } from 'react';
import RowButton from '../../RowButton/RowButton';
import RailPanel from '../RailPanel/RailPanel';
import ChevronIcon from '../../icons/ChevronIcon/ChevronIcon';
import type { RowProps } from '../../../@types/ui/RowProps';
import styles from './RailRow.module.css';

/** RailRow: everything in the rail. A button, an arrow where a switch also has options, a panel. */
function RailRow({ name, Icon, on, onClick, panel }: RowProps): ReactNode {
  const panelId = useId();
  return (
    <div className={styles.root}>
      <RowButton
        className={styles.main}
        name={name}
        Icon={Icon}
        on={on}
        onClick={onClick}
        popoverTarget={onClick ? undefined : panelId}
      />
      {onClick && panel && (
        <button
          type="button"
          className={styles.arrow}
          aria-label={`${name} options`}
          popoverTarget={panelId}
        >
          <ChevronIcon size={16} />
        </button>
      )}
      {panel && <RailPanel id={panelId}>{panel}</RailPanel>}
    </div>
  );
}

export default RailRow;
