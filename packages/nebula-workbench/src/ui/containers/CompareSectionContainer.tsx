import type { ReactNode } from 'react';
import { useAppDispatch, useAppSelector } from '../../state/hooks';
import { sectionToggled } from '../../state/slices/uiSlice';
import CompareSection from '../CompareSection/CompareSection';

function CompareSectionContainer(): ReactNode {
  const dispatch = useAppDispatch();
  const open = useAppSelector((state) => state.ui.openSections.compare);
  const id = useAppSelector((state) => state.nebula.id);
  const choice = useAppSelector((state) => state.nebula.choice);

  const stamp = useAppSelector((state) => state.nebula.draftStamp);

  if (!id) return null;
  return (
    <CompareSection
      open={open}
      onToggle={() => dispatch(sectionToggled('compare'))}
      id={id}
      choice={choice}
      stamp={stamp}
    />
  );
}

export default CompareSectionContainer;
