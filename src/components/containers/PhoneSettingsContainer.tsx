import { memo } from 'react';
import PhoneSettings from '../SettingsPanel/PhoneSettings';
import SheetRow from '../SheetRow/SheetRow';
import LayerRowsContainer from './LayerRowsContainer';
import LabelsRowContainer from './LabelsRowContainer';

/** The phone's Layers sheet: the rail's rows, laid out for a finger. */
function PhoneSettingsContainer(): React.ReactElement {
  return (
    <PhoneSettings
      layers={<LayerRowsContainer Row={SheetRow} />}
      labels={<LabelsRowContainer Row={SheetRow} />}
    />
  );
}

export default memo(PhoneSettingsContainer);
