import type { ReactNode } from 'react';
import PanelSlider from '../PanelSlider/PanelSlider';
import Select from '../../../../../src/components/common/Select/Select';
import { ALL_TONE_MAP_CURVES, toneMapCurveLabel } from '../../../../../src/data/toneMapCurve';
import type { ToneMapCurve } from '../../../../../src/@types/data/ToneMapCurve';
import { useAppDispatch, useAppSelector } from '../../state/hooks';
import { viewPatched } from '../../state/slices/viewSlice';
import { sectionToggled } from '../../state/slices/uiSlice';
import type { useViewLink } from '../../state/useViewLink';
import PanelRow from '../PanelRow/PanelRow';
import PanelSection from '../PanelSection/PanelSection';
import FinalPictureGroup from '../FinalPictureGroup/FinalPictureGroup';
import ViewLink from '../ViewLink/ViewLink';
import { VIEW_RANGES } from '../../data/viewRanges.constants';
import { useRestore } from '../../state/useRestore';
import EyeIcon from '../../../../../packages/shared/src/components/icons/EyeIcon/EyeIcon';

// The runtime's own list and numbers: they are the compositor shader's contract.
const CURVES = ALL_TONE_MAP_CURVES.map(String);
const CURVE_LABELS = Object.fromEntries(
  ALL_TONE_MAP_CURVES.map((curve) => [String(curve), toneMapCurveLabel(curve)]),
);

export type ViewSectionProps = {
  /** Held by the panel, so the address keeps up while this section is folded or away. */
  readonly viewLink: ReturnType<typeof useViewLink>;
  /** False until the engine is up. */
  readonly ready: boolean;
};

/** VIEW: the picture, whichever model draws it. */
function ViewSection({ viewLink, ready }: ViewSectionProps): ReactNode {
  const dispatch = useAppDispatch();
  const view = useAppSelector((state) => state.view);
  const open = useAppSelector((state) => state.ui.openSections.view);
  const { colourStrength: _modelPanels, ...picture } = view;
  const { exposure, tonemap, bloom, bloomThreshold } = picture;

  const restoreCurve = useRestore(['view.tonemap']);
  const onReset = useRestore(Object.keys(picture).map((key) => `view.${key}`));

  return (
    <PanelSection
      title="VIEW"
      icon={<EyeIcon size={14} />}
      open={open}
      onToggle={() => dispatch(sectionToggled('view'))}
      copyPayload={{ view: picture }}
      actions={<ViewLink {...viewLink} ready={ready} />}
      onReset={onReset}
    >
      <PanelSlider
        label="Exposure"
        value={exposure}
        {...VIEW_RANGES.exposure}
        step={0.02}
        onChange={(v) => dispatch(viewPatched({ exposure: v }))}
        path="view.exposure"
      />
      <PanelRow
        label="Tone curve"
        info="How bright light is squeezed into what a screen shows."
        onReset={restoreCurve}
      >
        <Select
          aria-label="Tone curve"
          value={String(tonemap)}
          options={CURVES}
          labels={CURVE_LABELS}
          onChange={(v) => dispatch(viewPatched({ tonemap: Number(v) as ToneMapCurve }))}
        />
      </PanelRow>
      <PanelSlider
        label="Bloom glow"
        value={bloom}
        {...VIEW_RANGES.bloom}
        step={0.02}
        onChange={(v) => dispatch(viewPatched({ bloom: v }))}
        path="view.bloom"
      />
      <PanelSlider
        label="Bloom threshold"
        value={bloomThreshold}
        {...VIEW_RANGES.bloomThreshold}
        step={0.05}
        onChange={(v) => dispatch(viewPatched({ bloomThreshold: v }))}
        path="view.bloomThreshold"
      />
      <FinalPictureGroup />
    </PanelSection>
  );
}

export default ViewSection;
