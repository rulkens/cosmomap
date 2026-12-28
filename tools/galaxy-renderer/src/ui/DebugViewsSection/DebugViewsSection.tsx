/**
 * DebugViewsSection — the three debug-view crossfade weights and the sliders
 * that tune them, grouped by what each drives (`DEBUG_VIEW_SLIDER_GROUPS`:
 * Dust, ISM map, Orientation). A view weight is in [0,1]: 0 is pure
 * galaxy, 1 the debug layer alone, and the three blend independently —
 * `RenderSettings` carries the crossfade contract.
 */
import type { ReactNode } from 'react';
import { useAppDispatch, useAppSelector } from '../../state/hooks';
import { sectionToggled } from '../../state/slices/uiSlice';
import PanelSection from '../PanelSection/PanelSection';
import { DEBUG_VIEW_SLIDER_GROUPS } from '../../data/debugViewSliderGroups';
import RenderSliderGroups from '../RenderSliderGroups/RenderSliderGroups';
import { useRestore } from '../../state/useRestore';
import { renderSliderPath } from '../../utils/renderSliderPath';
import BugIcon from '../../../../../packages/shared/src/components/icons/BugIcon/BugIcon';

function DebugViewsSection(): ReactNode {
  const dispatch = useAppDispatch();
  const open = useAppSelector((state) => state.ui.openSections.debugViews);

  const onReset = useRestore(
    DEBUG_VIEW_SLIDER_GROUPS.flatMap((group) => group.sliders.map(renderSliderPath)),
  );

  return (
    <PanelSection
      title="DEBUG VIEWS"
      icon={<BugIcon size={14} />}
      onReset={onReset}
      open={open}
      variant="nested"
      onToggle={() => dispatch(sectionToggled('debugViews'))}
    >
      <RenderSliderGroups groups={DEBUG_VIEW_SLIDER_GROUPS} />
    </PanelSection>
  );
}

export default DebugViewsSection;
