/** RowButton: a row's icon and name; a switch when `on` is given, else what opens a popover. */

import type { ReactNode } from 'react';
import cx from 'classnames';
import type { RowProps } from '../../@types/ui/RowProps';
import styles from './RowButton.module.css';

export type RowButtonProps = Omit<RowProps, 'panel'> & {
  readonly popoverTarget?: string;
  readonly className?: string;
};

function RowButton({
  name,
  Icon,
  on,
  onClick,
  popoverTarget,
  className,
}: RowButtonProps): ReactNode {
  return (
    <button
      type="button"
      className={cx(styles.root, className)}
      aria-pressed={on}
      popoverTarget={popoverTarget}
      onClick={onClick}
    >
      <span className={styles.chip}>
        <Icon size={18} />
      </span>
      <span className={styles.name}>{name}</span>
    </button>
  );
}

export default RowButton;
