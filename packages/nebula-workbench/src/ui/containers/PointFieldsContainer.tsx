import type { ReactNode } from 'react';
import { useAppDispatch, useAppSelector } from '../../state/hooks';
import { pointDeleted, pointDepthSet } from '../../state/slices/recipeSlice';
import PointFields from '../PointFields/PointFields';

function PointFieldsContainer(): ReactNode {
  const dispatch = useAppDispatch();
  const { history, layer, point } = useAppSelector((state) => state.recipe);
  const points = history?.now.layers[layer]?.points;
  const picked = point === null ? undefined : points?.[point];

  if (!history || !points || !picked) return null;
  return (
    <PointFields
      point={picked}
      zRangePc={history.now.zRangePc}
      canDelete={points.length > 1}
      onDepth={(z) => dispatch(pointDepthSet(z))}
      onDelete={() => dispatch(pointDeleted())}
    />
  );
}

export default PointFieldsContainer;
