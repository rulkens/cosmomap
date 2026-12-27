import type { ReactNode } from 'react';
import { useAppDispatch, useAppSelector } from '../../state/hooks';
import { sectionToggled } from '../../state/slices/uiSlice';
import type { MilkyWayFadeReadout } from '../../../@types/engine/MilkyWayFadeReadout';
import DebugViewsSection from '../DebugViewsSection/DebugViewsSection';
import FadeSection from '../FadeSection/FadeSection';
import MultiGalaxySection from '../MultiGalaxySection/MultiGalaxySection';
import PerfSection from '../PerfSection/PerfSection';
import PanelSection from '../PanelSection/PanelSection';
import { PERF_SLIDER_GROUPS } from '../../data/perfSliderGroups';
import { useRestore } from '../../state/useRestore';
import { renderSliderPath } from '../../utils/renderSliderPath';
import SlidersIcon from '../../../../../src/components/icons/SlidersIcon/SlidersIcon';

export type DeveloperSectionProps = {
  readonly fade: MilkyWayFadeReadout | null;
};

/** The panel's last row: what only someone working on the renderer needs. */
function DeveloperSection({ fade }: DeveloperSectionProps): ReactNode {
  const dispatch = useAppDispatch();
  const open = useAppSelector((state) => state.ui.openSections.developer);
  const model = useAppSelector((state) => state.document.look.model);

  const onReset = useRestore([
    'debug',
    'extras.enabled',
    'extras.count',
    ...PERF_SLIDER_GROUPS[model].flatMap((group) => group.sliders.map(renderSliderPath)),
  ]);

  return (
    <PanelSection
      title="DEVELOPER"
      icon={<SlidersIcon size={14} />}
      open={open}
      onToggle={() => dispatch(sectionToggled('developer'))}
      onReset={onReset}
    >
      <FadeSection readout={fade} />
      {model === 'field' && <DebugViewsSection />}
      {model === 'sprites' && <MultiGalaxySection />}
      <PerfSection />
    </PanelSection>
  );
}

export default DeveloperSection;
