import type { ReactNode } from 'react';
import Button from '@cosmomap/shared/src/components/common/Button/Button';
import UndoIcon from '@cosmomap/shared/src/components/icons/UndoIcon/UndoIcon';
import styles from './RecipeActions.module.css';

export type RecipeActionsProps = {
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  readonly dirty: boolean;
  readonly justSaved: boolean;
  readonly error: string | null;
  readonly onUndo: () => void;
  readonly onRedo: () => void;
  readonly onSave: () => void;
  readonly onRevert: () => void;
};

function RecipeActions({
  canUndo,
  canRedo,
  dirty,
  justSaved,
  error,
  onUndo,
  onRedo,
  onSave,
  onRevert,
}: RecipeActionsProps): ReactNode {
  return (
    <>
      <div className={styles.root}>
        <Button disabled={!canUndo} onClick={onUndo} aria-label="Undo" title="Undo (⌘Z)">
          <UndoIcon size={14} />
        </Button>
        <Button disabled={!canRedo} onClick={onRedo} aria-label="Redo" title="Redo (⇧⌘Z)">
          <span className={styles.mirrored}>
            <UndoIcon size={14} />
          </span>
        </Button>
        <Button variant="primary" disabled={!dirty} onClick={onSave}>
          {justSaved && !dirty ? 'Saved' : 'Save recipe'}
        </Button>
        <Button disabled={!dirty} onClick={onRevert}>
          Revert
        </Button>
      </div>
      {error && (
        <div className={styles.error} role="alert">
          {error}
        </div>
      )}
    </>
  );
}

export default RecipeActions;
