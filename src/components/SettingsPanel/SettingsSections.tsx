/**
 * SettingsSections — a section per layer row with settings (composition order, D13),
 * then the core containers. Shared by the desktop Panel and the phone sheet;
 * store reach lives in the containers it renders.
 */

import { memo, useMemo } from 'react';
import type { ReactNode } from 'react';
import type { Layer } from '../../@types/engine/layer/Layer';
import { APP_GUIDE_ROWS } from '../../compositions/appLayerRows';
import { layerUiContents } from '../../utils/layer/layerUiContents';
import LayerRowSectionContainer from '../containers/LayerRowSectionContainer';
import LabelsAndGuidesSectionContainer from '../containers/LabelsAndGuidesSectionContainer';
import DisplaySectionContainer from '../containers/DisplaySectionContainer';
import CameraControlsSectionContainer from '../containers/CameraControlsSectionContainer';

export type SettingsSectionsProps = {
  /** The composed Layers whose rows with settings render first, in order. */
  layers: readonly Layer<string, unknown>[];
};

export const SettingsSections = memo(function SettingsSections({
  layers,
}: SettingsSectionsProps): ReactNode {
  const sectionRows = useMemo(
    () => layerUiContents(layers, 'layerRow').filter((row) => row.Component !== undefined),
    [layers],
  );
  return (
    <>
      {sectionRows.map((row) => (
        <LayerRowSectionContainer key={row.toggle} row={row} />
      ))}
      <LabelsAndGuidesSectionContainer layerRows={APP_GUIDE_ROWS} />
      <DisplaySectionContainer />
      <CameraControlsSectionContainer />
    </>
  );
});
