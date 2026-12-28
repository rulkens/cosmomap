import type { ReactNode } from 'react';
import cx from 'classnames';
import { GALAXY_TYPE_LABELS } from '../../data/galaxyTypeLabels';
import { GALAXY_TYPES } from '../../data/galaxyTypes';
import GalaxyTypeIcon from '../GalaxyTypeIcon/GalaxyTypeIcon';
import segments from '../segments.module.css';
import styles from './GalaxyTypeGrid.module.css';

export type GalaxyTypeGridProps = {
  /** The open galaxy's type, which may be one no tile has (Sab, SBcd); then none is picked. */
  readonly type: string;
  readonly onPick: (type: (typeof GALAXY_TYPES)[number]) => void;
};

/** Every type a galaxy can be invented as: spirals and lenticulars over the ellipticals. */
function GalaxyTypeGrid({ type, onPick }: GalaxyTypeGridProps): ReactNode {
  return (
    <div className={styles.root} role="radiogroup" aria-label="Type">
      {GALAXY_TYPES.map((name) => (
        <label
          key={name}
          className={cx(styles.tile, name === type && segments.picked)}
          title={GALAXY_TYPE_LABELS[name]}
        >
          <input
            type="radio"
            name="galaxyType"
            className={segments.radio}
            aria-label={GALAXY_TYPE_LABELS[name]}
            checked={name === type}
            onChange={() => onPick(name)}
          />
          <GalaxyTypeIcon type={name} size={22} />
          {name}
        </label>
      ))}
    </div>
  );
}

export default GalaxyTypeGrid;
