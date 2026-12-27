import type { ReactNode } from 'react';
import { nebulaBakeUrl } from '../../utils/nebulaBakeUrl';
import { useAppDispatch, useAppSelector } from '../../state/hooks';
import { pointAdded, pointDeleted, pointMoved, pointPicked } from '../../state/slices/recipeSlice';
import DepthMap from '../DepthMap/DepthMap';

function DepthMapContainer(): ReactNode {
  const dispatch = useAppDispatch();
  const id = useAppSelector((state) => state.nebula.id);
  const { history, layer, point } = useAppSelector((state) => state.recipe);

  if (!id || !history) return null;
  return (
    <DepthMap
      recipe={history.now}
      src={nebulaBakeUrl(id, 'shipped', 'starless.png')}
      layer={layer}
      point={point}
      onPick={(address) => dispatch(pointPicked(address))}
      onAdd={(at) => dispatch(pointAdded(at))}
      onMove={(at) => dispatch(pointMoved(at))}
      onDelete={() => dispatch(pointDeleted())}
    />
  );
}

export default DepthMapContainer;
