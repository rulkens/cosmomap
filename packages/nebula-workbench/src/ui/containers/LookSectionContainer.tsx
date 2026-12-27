import type { ReactNode } from 'react';
import { saveLook } from '../../state/commands/saveLook';
import { useAppDispatch, useAppSelector, useAppStore } from '../../state/hooks';
import { lookPatched } from '../../state/slices/lookSlice';
import { sectionToggled } from '../../state/slices/uiSlice';
import LookSection from '../LookSection/LookSection';

function LookSectionContainer(): ReactNode {
  const dispatch = useAppDispatch();
  const store = useAppStore();
  const open = useAppSelector((state) => state.ui.openSections.look);
  const { edited, saved, justSaved, error } = useAppSelector((state) => state.look);

  if (!edited || !saved) return null;
  return (
    <LookSection
      open={open}
      onToggle={() => dispatch(sectionToggled('look'))}
      look={edited}
      saved={saved}
      justSaved={justSaved}
      error={error}
      onChange={(patch) => dispatch(lookPatched(patch))}
      onSave={() => void saveLook(store)}
    />
  );
}

export default LookSectionContainer;
