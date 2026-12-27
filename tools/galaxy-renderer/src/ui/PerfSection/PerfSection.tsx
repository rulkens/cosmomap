import type { ReactNode } from 'react';
import { useAppDispatch, useAppSelector } from '../../state/hooks';
import { sectionToggled } from '../../state/slices/uiSlice';
import { PERF_SLIDER_GROUPS } from '../../data/perfSliderGroups';
import PanelSection from '../PanelSection/PanelSection';
import RenderSliderGroups from '../RenderSliderGroups/RenderSliderGroups';
import { perfCopyPayload } from './utils/perfCopyPayload';
import { useRestore } from '../../state/useRestore';
import { renderSliderPath } from '../../utils/renderSliderPath';
import GaugeIcon from '../../../../../src/components/icons/GaugeIcon/GaugeIcon';

/**
 * the PERFORMANCE knobs, clustered by the render target or
 * tier each one drives (`PERF_SLIDER_GROUPS`). The copy payload is derived
 * from the same table, so a new knob lands in both.
 */
function PerfSection(): ReactNode {
  const dispatch = useAppDispatch();
  const look = useAppSelector((state) => state.document.look);
  const debug = useAppSelector((state) => state.debug);
  const open = useAppSelector((state) => state.ui.openSections.perf);

  const onReset = useRestore(
    PERF_SLIDER_GROUPS[look.model].flatMap((group) => group.sliders.map(renderSliderPath)),
  );

  return (
    <PanelSection
      title="PERFORMANCE"
      icon={<GaugeIcon size={14} />}
      onReset={onReset}
      open={open}
      variant="nested"
      onToggle={() => dispatch(sectionToggled('perf'))}
      copyPayload={perfCopyPayload(look, debug)}
    >
      <RenderSliderGroups groups={PERF_SLIDER_GROUPS[look.model]} />
    </PanelSection>
  );
}

export default PerfSection;
