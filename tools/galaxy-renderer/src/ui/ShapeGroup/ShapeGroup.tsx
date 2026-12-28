import type { ReactNode } from 'react';
import { classifyHubbleType } from '../../../../../src/services/engine/galaxyGenerator/shared/classifyHubbleType';
import { buildShapeSliders } from '../../data/buildShapeSliders';
import { SHAPE_ROWS } from '../../data/shapeRows';
import { useAppSelector } from '../../state/hooks';
import GalaxySliders from '../GalaxySliders/GalaxySliders';
import MeasureGroup from '../MeasureGroup/MeasureGroup';
import DiscRingIcon from '../../../../../packages/shared/src/components/icons/DiscRingIcon/DiscRingIcon';

/** The galaxy's shape as Field and Sprites draw it: its sizes, then their own knobs. */
function ShapeGroup(): ReactNode {
  const type = useAppSelector((state) => state.document.galaxy?.now.hubbleType);
  const specs = type ? buildShapeSliders(classifyHubbleType(type)) : [];

  return (
    <MeasureGroup
      title="Shape"
      icon={<DiscRingIcon size={14} />}
      rows={SHAPE_ROWS}
      paths={['document.look.recipe']}
    >
      <GalaxySliders specs={specs} />
    </MeasureGroup>
  );
}

export default ShapeGroup;
