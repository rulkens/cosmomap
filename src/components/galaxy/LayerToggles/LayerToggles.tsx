/** What is drawn over the picture: one row each, with no box, the switch at the row's end. */
import { memo, type ComponentType } from 'react';
import type { IconProps } from '../../../../packages/shared/src/components/Icon/Icon';
import styles from './LayerToggles.module.css';

export type LayerTogglesProps = {
  readonly rows: readonly {
    readonly id: string;
    readonly label: string;
    readonly keys: string;
    readonly icon: ComponentType<Pick<IconProps, 'size'>>;
    readonly checked: boolean;
    readonly disabled?: boolean;
  }[];
  readonly onToggle: (id: string) => void;
};

function LayerToggles({ rows, onToggle }: LayerTogglesProps) {
  return (
    <div className={styles.root}>
      {rows.map(({ id, label, keys, icon: Glyph, checked, disabled }) => (
        <label key={id}>
          <Glyph size={16} />
          <span>{label}</span>
          <kbd aria-hidden="true">{keys}</kbd>
          <input
            type="checkbox"
            role="switch"
            className={styles.switch}
            checked={checked}
            disabled={disabled}
            onChange={() => onToggle(id)}
          />
        </label>
      ))}
    </div>
  );
}

export default memo(LayerToggles);
