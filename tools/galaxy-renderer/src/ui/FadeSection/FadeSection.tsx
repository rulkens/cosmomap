/**
 * FadeSection — the app's Milky-Way visibility fade, as a tuning surface.
 *
 * The knobs are ordinary `debugPatched` sliders; the part that earns the
 * component is the readout. The two bands MULTIPLY, so a single alpha cannot
 * say which one closed — and with the anchor set to `sun` (the app's own
 * keying) the approach band never closes at all, because flying to the galactic
 * centre still leaves the camera ~8 kpc from the Sun. Showing both factors and
 * both distances is what makes that visible instead of mysterious.
 */
import type { ReactNode } from 'react';
import type { FadeAnchor } from '../../../@types/engine/FadeAnchor';
import type { MilkyWayFadeReadout } from '../../../@types/engine/MilkyWayFadeReadout';
import { useAppDispatch, useAppSelector } from '../../state/hooks';
import { debugPatched } from '../../state/slices/debugSlice';
import { sectionToggled } from '../../state/slices/uiSlice';
import Select from '../../../../../src/components/common/Select/Select';
import PanelRow from '../PanelRow/PanelRow';
import PanelSection from '../PanelSection/PanelSection';
import Readout from '../Readout/Readout';
import ToggleRow from '../ToggleRow/ToggleRow';
import PanelSlider from '../PanelSlider/PanelSlider';
import { useRestore } from '../../state/useRestore';
import { DEFAULT_DEBUG_STATE } from '../../data/defaultDebugState';
import { FADE_ANCHORS } from '../../data/fadeAnchors.constants';
import { FADE_RANGES } from '../../data/fadeRanges.constants';
import FadeIcon from '../../../../../packages/shared/src/components/icons/FadeIcon/FadeIcon';

export type FadeSectionProps = {
  /** Last published frame's fade; null until the engine's first report. */
  readonly readout: MilkyWayFadeReadout | null;
};

const ANCHOR_LABELS: Readonly<Record<FadeAnchor, string>> = {
  sun: 'Sun',
  galacticCentre: 'Galactic centre',
  none: 'None',
};

/** Fixed decimals would print either `5000.00` or `0.00`; the range is 5 decades. */
function kpc(value: number): string {
  if (value >= 100) return `${value.toFixed(0)} kpc`;
  if (value >= 1) return `${value.toFixed(2)} kpc`;
  return `${value.toFixed(4)} kpc`;
}

/** Units only — the kpc twin doubled the readout's width and pushed the slider track to a stub. The conversion still rides the slider's `info`. */
function units(value: number): string {
  return `${value.toFixed(2)} u`;
}

function FadeSection({ readout }: FadeSectionProps): ReactNode {
  const dispatch = useAppDispatch();
  const debug = useAppSelector((state) => state.debug);
  const open = useAppSelector((state) => state.ui.openSections.fade);

  const restoreAnchor = useRestore(['debug.fadeAnchor']);
  const onReset = useRestore(
    Object.keys(DEFAULT_DEBUG_STATE)
      .filter((key) => key.startsWith('fade'))
      .map((key) => `debug.${key}`),
  );

  return (
    <PanelSection
      title="MILKY WAY FADE"
      icon={<FadeIcon size={14} />}
      onReset={onReset}
      variant="nested"
      open={open}
      onToggle={() => dispatch(sectionToggled('fade'))}
      copyPayload={{
        debug: {
          fadeEnabled: debug.fadeEnabled,
          fadeAnchor: debug.fadeAnchor,
          fadeApproachFullAt: debug.fadeApproachFullAt,
          fadeApproachGoneAt: debug.fadeApproachGoneAt,
          fadeFullPx: debug.fadeFullPx,
          fadeGonePx: debug.fadeGonePx,
        },
      }}
    >
      <ToggleRow
        label="Visibility fade"
        info="Fades the star cloud out when the camera dives in or pulls far away."
        path="debug.fadeEnabled"
        checked={debug.fadeEnabled}
        onChange={(fadeEnabled) => dispatch(debugPatched({ fadeEnabled }))}
      />
      <PanelRow
        label="Measured from"
        info="The point the camera's distance is taken from."
        onReset={restoreAnchor}
      >
        <Select
          aria-label="Distance measured from"
          value={debug.fadeAnchor}
          options={FADE_ANCHORS}
          labels={ANCHOR_LABELS}
          onChange={(fadeAnchor) => dispatch(debugPatched({ fadeAnchor }))}
        />
      </PanelRow>

      <PanelSlider
        label="Approach · full at"
        value={debug.fadeApproachFullAt}
        {...FADE_RANGES.fadeApproachFullAt}
        step={0.05}
        format={units}
        onChange={(v) => dispatch(debugPatched({ fadeApproachFullAt: v }))}
        path="debug.fadeApproachFullAt"
        info="The near-side band: the cloud dissolves as the camera dives in, handing off to the real Gaia star catalog. Sliders are in generator units — one unit is 1.67 kpc — and seed from the app's own 2 kpc / 200 pc edges."
      />
      <PanelSlider
        label="Approach · gone at"
        value={debug.fadeApproachGoneAt}
        {...FADE_RANGES.fadeApproachGoneAt}
        step={0.01}
        format={units}
        onChange={(v) => dispatch(debugPatched({ fadeApproachGoneAt: v }))}
        path="debug.fadeApproachGoneAt"
      />
      <PanelSlider
        label="Apparent size · full at"
        value={debug.fadeFullPx}
        {...FADE_RANGES.fadeFullPx}
        step={0.5}
        format={(v) => `${v.toFixed(1)} px`}
        onChange={(v) => dispatch(debugPatched({ fadeFullPx: v }))}
        path="debug.fadeFullPx"
        info="The far-side band: below a few pixels of on-screen diameter the sprites collapse into an aliased shimmer, so the cloud fades out. Keyed on apparent size rather than distance so it adapts to fov and window height for free."
      />
      <PanelSlider
        label="Apparent size · gone at"
        value={debug.fadeGonePx}
        {...FADE_RANGES.fadeGonePx}
        step={0.5}
        format={(v) => `${v.toFixed(1)} px`}
        onChange={(v) => dispatch(debugPatched({ fadeGonePx: v }))}
        path="debug.fadeGonePx"
      />

      <Readout
        title="Live · both bands multiply"
        rows={[
          ['from centre', readout ? kpc(readout.centreDistKpc) : '—'],
          ['from anchor', readout ? kpc(readout.anchorDistKpc) : '—'],
          ['disc diameter', readout ? `${readout.apparentPx.toFixed(1)} px` : '—'],
          ['approach band', readout ? readout.approach.toFixed(3) : '—'],
          ['apparent band', readout ? readout.apparent.toFixed(3) : '—'],
        ]}
        total={['alpha', readout ? readout.alpha.toFixed(3) : '—']}
      />
    </PanelSection>
  );
}

export default FadeSection;
