import type { ReactNode } from 'react';
import type { OrientationDiagnostics } from '../../../@types/engine/OrientationDiagnostics';
import ArmFieldSection from '../ArmFieldSection/ArmFieldSection';
import DustCloudSection from '../DustCloudSection/DustCloudSection';
import DustSection from '../DustSection/DustSection';
import FieldSection from '../FieldSection/FieldSection';
import HiiSection from '../HiiSection/HiiSection';
import IsmMapSection from '../IsmMapSection/IsmMapSection';
import MapColourGroup from '../MapColourGroup/MapColourGroup';
import ShapeGroup from '../ShapeGroup/ShapeGroup';

export type FieldModelSectionProps = {
  readonly orientationDiagnostics: OrientationDiagnostics | null;
};

/** The field model's settings: the Gaussian mixture and its fluid dust map. */
function FieldModelSection({ orientationDiagnostics }: FieldModelSectionProps): ReactNode {
  return (
    <>
      <ShapeGroup />
      <MapColourGroup />
      <IsmMapSection diagnostics={orientationDiagnostics} />
      <FieldSection />
      <ArmFieldSection />
      <HiiSection />
      <DustSection />
      <DustCloudSection />
    </>
  );
}

export default FieldModelSection;
