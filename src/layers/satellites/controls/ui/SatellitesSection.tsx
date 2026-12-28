import { memo } from 'react';
import styles from '../../../../components/common/controlRow.module.css';
import { SATELLITE_CLASSES } from '../../../../data/satellites/satelliteClasses';
import { SATELLITE_CLASS_LABELS } from '../data/satelliteClassLabels';
import type { SatelliteClass } from '../../../../@types/satellites/SatelliteClass';
import type { SatellitesSettings } from '../../@types/SatellitesSettings';

type SatellitesSectionProps = {
  items: SatellitesSettings['items'];
  onToggleClass: (cls: SatelliteClass, enabled: boolean) => void;
};

/** The satellites' settings: one switch per class. Props only. */
function SatellitesSection({ items, onToggleClass }: SatellitesSectionProps) {
  return (
    <>
      {SATELLITE_CLASSES.map((cls) => (
        <div className={styles.row} key={cls}>
          <label htmlFor={`toggle-satellite-class-${cls}`}>{SATELLITE_CLASS_LABELS[cls]}</label>
          <input
            id={`toggle-satellite-class-${cls}`}
            type="checkbox"
            className={styles.toggle}
            checked={items[cls].enabled}
            onChange={(e) => onToggleClass(cls, e.target.checked)}
          />
        </div>
      ))}
    </>
  );
}

export default memo(SatellitesSection);
