import { memo } from 'react';
import HudRail from '../HudRail/HudRail';
import RailRow from '../HudRail/RailRow/RailRow';
import ViewSettings from '../ViewSettings/ViewSettings';
import LayerRowsContainer from './LayerRowsContainer';
import LabelsRowContainer from './LabelsRowContainer';
import { useAppSelector } from '../../store/hooks';
import { selectPaletteOpen, selectSplashVisible } from '../../state/ui/selectors';

/** Store boundary for the desktop's layer rail: not there under the splash or the palette. */
function HudRailContainer(): React.ReactElement | null {
  const paletteOpen = useAppSelector(selectPaletteOpen);
  const splashVisible = useAppSelector(selectSplashVisible);

  if (splashVisible || paletteOpen) return null;
  return (
    <HudRail
      layers={<LayerRowsContainer Row={RailRow} />}
      labels={<LabelsRowContainer Row={RailRow} />}
      viewSettings={<ViewSettings />}
    />
  );
}

export default memo(HudRailContainer);
