import type { ReactNode } from 'react';
import { useAppDispatch, useAppSelector } from '../../state/hooks';
import { dustSet } from '../../state/slices/recipeSlice';
import { sectionToggled } from '../../state/slices/uiSlice';
import DustSection from '../DustSection/DustSection';

function DustSectionContainer(): ReactNode {
  const dispatch = useAppDispatch();
  const open = useAppSelector((state) => state.ui.openSections.dust);
  const dust = useAppSelector((state) => state.recipe.history?.now.dust);

  if (!dust) return null;
  return (
    <DustSection
      open={open}
      onToggle={() => dispatch(sectionToggled('dust'))}
      dust={dust}
      onChange={(patch) => dispatch(dustSet(patch))}
    />
  );
}

export default DustSectionContainer;
