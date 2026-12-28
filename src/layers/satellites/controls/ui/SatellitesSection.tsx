/**
 * SatellitesSection — the Settings panel's satellites group: the master switch on the header and
 * one switch per class. A pure function of props, like `StarsSection`; the master shows
 * "mixed" while it is on and some class is off.
 */

import { memo } from 'react';
import styles from '../../../../components/SettingsPanel/SettingsPanel.module.css';
import { SATELLITE_CLASSES } from '../../../../data/satellites/satelliteClasses';
import { SATELLITE_CLASS_LABELS } from '../data/satelliteClassLabels';
import type { SatelliteClass } from '../../../../@types/satellites/SatelliteClass';
import type { SatellitesSettings } from '../../@types/SatellitesSettings';

type SatellitesSectionProps = {
  items: SatellitesSettings['items'];
  onToggleClass: (cls: SatelliteClass, enabled: boolean) => void;
};

function SatellitesSection({ items, onToggleClass }: SatellitesSectionProps) {
  return (
    <>
      {SATELLITE_CLASSES.map((cls) => (
        <div className={styles.panelRow} key={cls}>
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
