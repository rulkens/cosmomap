import type { ReactNode } from 'react';
import { useAppDispatch, useAppSelector } from '../../state/hooks';
import { lightSet } from '../../state/slices/recipeSlice';
import { sectionToggled } from '../../state/slices/uiSlice';
import LightSection from '../LightSection/LightSection';

function LightSectionContainer(): ReactNode {
  const dispatch = useAppDispatch();
  const open = useAppSelector((state) => state.ui.openSections.light);
  const positionPc = useAppSelector((state) => state.recipe.history?.now.light.positionPc);

  if (!positionPc) return null;
  return (
    <LightSection
      open={open}
      onToggle={() => dispatch(sectionToggled('light'))}
      positionPc={positionPc}
      onChange={(axis, value) => dispatch(lightSet({ axis, value }))}
    />
  );
}

export default LightSectionContainer;
