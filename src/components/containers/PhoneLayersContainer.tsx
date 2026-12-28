import { memo } from 'react';
import PhoneLayers from '../PhoneLayers/PhoneLayers';
import SheetRow from '../SheetRow/SheetRow';
import LayerRowsContainer from './LayerRowsContainer';
import LabelsRowContainer from './LabelsRowContainer';

/** The phone's Layers sheet: the rail's rows, laid out for a finger. */
function PhoneLayersContainer(): React.ReactElement {
  return (
    <PhoneLayers
      layers={<LayerRowsContainer Row={SheetRow} />}
      labels={<LabelsRowContainer Row={SheetRow} />}
    />
  );
}

export default memo(PhoneLayersContainer);
