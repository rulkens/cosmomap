import type { ReactNode } from 'react';
import { classifyHubbleType } from '../../../../../src/services/engine/galaxyGenerator/shared/classifyHubbleType';
import { buildShapeSliders } from '../../data/buildShapeSliders';
import { MEASURE_ROWS } from '../../data/measureRows';
import { SHAPE_ROWS } from '../../data/shapeRows';
import { useAppSelector } from '../../state/hooks';
import GalaxySliders from '../GalaxySliders/GalaxySliders';
import MeasureGroup from '../MeasureGroup/MeasureGroup';
import DiscRingIcon from '../../../../../packages/shared/src/components/icons/DiscRingIcon/DiscRingIcon';
import SpiralIcon from '../../../../../src/components/icons/SpiralIcon/SpiralIcon';

/** The galaxy's shape as Field and Sprites draw it: its sizes, then their own knobs. */
function ShapeGroup(): ReactNode {
  const type = useAppSelector((state) => state.document.galaxy?.now.hubbleType);
  const spiral = useAppSelector((state) => state.document.look.recipe.arms.kind === 'spiral');
  const specs = type ? buildShapeSliders(classifyHubbleType(type), spiral) : [];

  return (
    <>
      <MeasureGroup
        title="Shape"
        icon={<DiscRingIcon size={14} />}
        rows={SHAPE_ROWS}
        paths={['document.look.recipe']}
      >
        <GalaxySliders specs={specs} />
      </MeasureGroup>
      {/* A spiral recipe draws its own arms; only traced curves answer these. */}
      {!spiral && (
        <MeasureGroup title="Arms" icon={<SpiralIcon size={14} />} rows={MEASURE_ROWS.arms} />
      )}
    </>
  );
}

export default ShapeGroup;
