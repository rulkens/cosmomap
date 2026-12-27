import type { ReactNode } from 'react';
import { saveRecipe } from '../../state/commands/saveRecipe';
import { useAppDispatch, useAppSelector, useAppStore } from '../../state/hooks';
import { redone, reverted, undone } from '../../state/slices/recipeSlice';
import RecipeActions from '../RecipeActions/RecipeActions';

function RecipeActionsContainer(): ReactNode {
  const dispatch = useAppDispatch();
  const store = useAppStore();
  const { history, saved, justSaved, error } = useAppSelector((state) => state.recipe);

  if (!history) return null;
  return (
    <RecipeActions
      canUndo={history.past.length > 0}
      canRedo={history.future.length > 0}
      // Undo gives the very object back, so identity says "as saved" for every path but a redraw.
      dirty={history.now !== saved && JSON.stringify(history.now) !== JSON.stringify(saved)}
      justSaved={justSaved}
      error={error}
      onUndo={() => dispatch(undone())}
      onRedo={() => dispatch(redone())}
      onSave={() => void saveRecipe(store)}
      onRevert={() => dispatch(reverted())}
    />
  );
}

export default RecipeActionsContainer;
