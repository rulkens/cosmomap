/** PhoneLayers: the Layers sheet's content. MobileSheet owns the surface and title. */

import type { ReactNode } from 'react';
import SheetRow from '../SheetRow/SheetRow';
import SlidersIcon from '../icons/SlidersIcon/SlidersIcon';
import ViewSettings from '../ViewSettings/ViewSettings';
import styles from './PhoneLayers.module.css';

export type PhoneLayersProps = {
  /** List items. */
  readonly layers: ReactNode;
  readonly labels: ReactNode;
};

function PhoneLayers({ layers, labels }: PhoneLayersProps): ReactNode {
  return (
    <>
      <ul role="list" aria-label="Layers" className={styles.list}>
        {layers}
      </ul>
      {labels}
      <SheetRow name="View settings" Icon={SlidersIcon} panel={<ViewSettings />} />
    </>
  );
}

export default PhoneLayers;
