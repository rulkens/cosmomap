import { useCallback, type ReactNode } from 'react';
import { useAppDispatch, useAppSelector } from '../../state/hooks';
import { gestureEnded, redone, undone } from '../../state/slices/recipeSlice';
import { sectionToggled } from '../../state/slices/uiSlice';
import RecipePanel from '../RecipePanel/RecipePanel';
import BakeContainer from './BakeContainer';
import DepthMapContainer from './DepthMapContainer';
import DustSectionContainer from './DustSectionContainer';
import LayerListContainer from './LayerListContainer';
import LightSectionContainer from './LightSectionContainer';
import PointFieldsContainer from './PointFieldsContainer';
import RecipeActionsContainer from './RecipeActionsContainer';

function RecipePanelContainer(): ReactNode {
  const dispatch = useAppDispatch();
  const open = useAppSelector((state) => state.ui.openSections.recipe);
  const loaded = useAppSelector((state) => state.recipe.history !== null);
  const undo = useCallback(() => void dispatch(undone()), [dispatch]);
  const redo = useCallback(() => void dispatch(redone()), [dispatch]);

  if (!loaded) return null;
  return (
    <RecipePanel
      open={open}
      onToggle={() => dispatch(sectionToggled('recipe'))}
      onUndo={undo}
      onRedo={redo}
      onGestureEnd={() => dispatch(gestureEnded())}
      footer={
        <>
          <RecipeActionsContainer />
          <BakeContainer />
        </>
      }
    >
      <DepthMapContainer />
      <PointFieldsContainer />
      <LayerListContainer />
      <DustSectionContainer />
      <LightSectionContainer />
    </RecipePanel>
  );
}

export default RecipePanelContainer;
