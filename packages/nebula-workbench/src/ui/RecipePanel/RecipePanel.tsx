import type { ReactNode } from 'react';
import CollapsibleSection from '@cosmomap/shared/src/components/common/CollapsibleSection/CollapsibleSection';
import { useUndoKeys } from './hooks/useUndoKeys';
import styles from './RecipePanel.module.css';

export type RecipePanelProps = {
  readonly open: boolean;
  readonly onToggle: () => void;
  readonly onUndo: () => void;
  readonly onRedo: () => void;
  /** A drag or key press is over: the next edit is its own undo step. */
  readonly onGestureEnd: () => void;
  readonly children: ReactNode;
  /** Pinned under the scrolling part. */
  readonly footer: ReactNode;
};

function RecipePanel({
  open,
  onToggle,
  onUndo,
  onRedo,
  onGestureEnd,
  children,
  footer,
}: RecipePanelProps): ReactNode {
  useUndoKeys(onUndo, onRedo);

  return (
    <aside className={styles.root} onPointerUp={onGestureEnd} onKeyUp={onGestureEnd}>
      <div className={styles.scroll}>
        <CollapsibleSection title="RECIPE" open={open} onToggle={onToggle}>
          {children}
        </CollapsibleSection>
      </div>
      {open && <div className={styles.footer}>{footer}</div>}
    </aside>
  );
}

export default RecipePanel;
