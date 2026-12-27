import type { ReactNode } from 'react';
import cx from 'classnames';
import type { NebulaRecipeLayer } from '../../../../../src/@types/data/nebula/NebulaRecipeLayer';
import styles from './LayerList.module.css';

export type LayerListProps = {
  readonly layers: readonly NebulaRecipeLayer[];
  readonly picked: number;
  readonly onPick: (layer: number) => void;
};

function LayerList({ layers, picked, onPick }: LayerListProps): ReactNode {
  return (
    <ul className={styles.root}>
      {layers.map((layer, i) => (
        <li key={layer.name}>
          <button
            type="button"
            className={cx(styles.layer, i === picked && styles.picked)}
            aria-pressed={i === picked}
            onClick={() => onPick(i)}
          >
            <span className={styles.head}>
              <span>{layer.name}</span>
              <span className={styles.basis}>{layer.basis}</span>
            </span>
            <span className={styles.source}>{layer.source}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

export default LayerList;
