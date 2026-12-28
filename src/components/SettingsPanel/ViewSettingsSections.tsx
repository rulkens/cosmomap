import type { ReactNode } from 'react';
import TierChipContainer from '../containers/TierChipContainer';
import DisplaySectionContainer from '../containers/DisplaySectionContainer';
import CameraControlsSectionContainer from '../containers/CameraControlsSectionContainer';

/** ViewSettingsSections: the settings of the view itself, shared by the rail and the phone sheet. */
function ViewSettingsSections(): ReactNode {
  return (
    <>
      <TierChipContainer />
      <DisplaySectionContainer />
      <CameraControlsSectionContainer />
    </>
  );
}

export default ViewSettingsSections;
