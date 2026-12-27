import type { ReactNode } from 'react';
import { useAppDispatch, useAppSelector } from '../../state/hooks';
import { layerPicked } from '../../state/slices/recipeSlice';
import LayerList from '../LayerList/LayerList';

function LayerListContainer(): ReactNode {
  const dispatch = useAppDispatch();
  const { history, layer } = useAppSelector((state) => state.recipe);

  if (!history) return null;
  return (
    <LayerList
      layers={history.now.layers}
      picked={layer}
      onPick={(next) => dispatch(layerPicked(next))}
    />
  );
}

export default LayerListContainer;
