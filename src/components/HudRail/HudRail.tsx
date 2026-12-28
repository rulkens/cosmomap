/** HudRail: bottom left on desktop, the layer rows in one box and, under them, Labels and View. */

import { useState, type ReactNode } from 'react';
import cx from 'classnames';
import RailBox from './RailBox/RailBox';
import RailRow from './RailRow/RailRow';
import DoubleChevronIcon from '../icons/DoubleChevronIcon/DoubleChevronIcon';
import SlidersIcon from '../icons/SlidersIcon/SlidersIcon';
import styles from './HudRail.module.css';

export type HudRailProps = {
  /** List items. */
  readonly layers: ReactNode;
  readonly labels: ReactNode;
  readonly viewSettings: ReactNode;
};

function HudRail({ layers, labels, viewSettings }: HudRailProps): ReactNode {
  const [wide, setWide] = useState(false);
  return (
    <div className={cx(styles.root, wide && styles.wide)}>
      <RailBox label="Layers">
        <ul role="list" className={styles.list}>
          {layers}
        </ul>
        <div className={styles.expand}>
          <RailRow
            name={wide ? 'Hide names' : 'Show names'}
            Icon={DoubleChevronIcon}
            onClick={() => setWide(!wide)}
          />
        </div>
      </RailBox>
      <RailBox label="View">
        {labels}
        <RailRow name="View settings" Icon={SlidersIcon} panel={viewSettings} />
      </RailBox>
    </div>
  );
}

export default HudRail;
