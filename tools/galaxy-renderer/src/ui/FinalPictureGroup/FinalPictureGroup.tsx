import type { ReactNode } from 'react';
import PanelSlider from '../PanelSlider/PanelSlider';
import PanelGroup from '../PanelGroup/PanelGroup';
import ToggleRow from '../ToggleRow/ToggleRow';
import { useAppDispatch, useAppSelector } from '../../state/hooks';
import { viewPatched } from '../../state/slices/viewSlice';
import { VIEW_RANGES } from '../../data/viewRanges.constants';
import { useRestore } from '../../state/useRestore';
import FadeIcon from '../../../../../packages/shared/src/components/icons/FadeIcon/FadeIcon';

const PATHS = ['whiteBalanceK', 'tint', 'saturation', 'contrast', 'vignette', 'gammaEncode'].map(
  (key) => `view.${key}`,
);

/** The finish this workbench puts on every model's picture; the app has none of it. */
function FinalPictureGroup(): ReactNode {
  const dispatch = useAppDispatch();
  const view = useAppSelector((state) => state.view);
  const onReset = useRestore(PATHS);

  return (
    <PanelGroup
      title="Final picture"
      icon={<FadeIcon size={14} />}
      info="In this tool only, not in the app."
      onReset={onReset}
    >
      <PanelSlider
        label="White balance"
        value={view.whiteBalanceK}
        {...VIEW_RANGES.whiteBalanceK}
        step={50}
        format={(v) => `${v} K`}
        onChange={(v) => dispatch(viewPatched({ whiteBalanceK: v }))}
        path="view.whiteBalanceK"
        info="The light shown as white: 6500 K = as rendered, lower is cooler."
      />
      <PanelSlider
        label="Tint"
        value={view.tint}
        {...VIEW_RANGES.tint}
        step={0.05}
        onChange={(v) => dispatch(viewPatched({ tint: v }))}
        path="view.tint"
        info="Below 0 is greener, above 0 more magenta."
      />
      <PanelSlider
        label="Saturation"
        value={view.saturation}
        {...VIEW_RANGES.saturation}
        step={0.02}
        onChange={(v) => dispatch(viewPatched({ saturation: v }))}
        path="view.saturation"
      />
      <PanelSlider
        label="Contrast"
        value={view.contrast}
        {...VIEW_RANGES.contrast}
        step={0.02}
        onChange={(v) => dispatch(viewPatched({ contrast: v }))}
        path="view.contrast"
        info="Around mid grey, after the tone curve."
      />
      <PanelSlider
        label="Vignette"
        value={view.vignette}
        {...VIEW_RANGES.vignette}
        step={0.02}
        onChange={(v) => dispatch(viewPatched({ vignette: v }))}
        path="view.vignette"
      />
      <ToggleRow
        label="Gamma encode"
        info="Applies pow 1/2.2. The app writes linear light with no encode; this is the A/B."
        path="view.gammaEncode"
        checked={view.gammaEncode}
        onChange={(v) => dispatch(viewPatched({ gammaEncode: v }))}
      />
    </PanelGroup>
  );
}

export default FinalPictureGroup;
