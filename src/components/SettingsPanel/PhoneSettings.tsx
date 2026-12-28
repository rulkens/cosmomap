/** PhoneSettings: the Layers sheet's content. MobileSheet owns the surface and title. */

import type { ReactNode } from 'react';
import SheetRow from '../SheetRow/SheetRow';
import SlidersIcon from '../icons/SlidersIcon/SlidersIcon';
import ViewSettingsSections from './ViewSettingsSections';
import styles from './PhoneSettings.module.css';

export type PhoneSettingsProps = {
  /** List items. */
  readonly layers: ReactNode;
  readonly labels: ReactNode;
};

function PhoneSettings({ layers, labels }: PhoneSettingsProps): ReactNode {
  return (
    <>
      <ul role="list" aria-label="Layers" className={styles.list}>
        {layers}
      </ul>
      {labels}
      <SheetRow name="View settings" Icon={SlidersIcon} panel={<ViewSettingsSections />} />
    </>
  );
}

export default PhoneSettings;
