import type { ReactNode } from 'react';
import PanelSlider from '../PanelSlider/PanelSlider';
import PanelSection from '../PanelSection/PanelSection';
import { useAppDispatch, useAppSelector } from '../../state/hooks';
import { spriteCloudPatched } from '../../state/slices/documentSlice';
import { sectionToggled } from '../../state/slices/uiSlice';
import { useRestore } from '../../state/useRestore';
import ParticlesIcon from '../../../../../src/components/icons/ParticlesIcon/ParticlesIcon';

/** The star pass's knobs. */
function SpriteRenderSection(): ReactNode {
  const dispatch = useAppDispatch();
  const cloud = useAppSelector((state) => state.document.look.sprites.cloud);
  const open = useAppSelector((state) => state.ui.openSections.render);
  const { sizeScale, starIntensity, starPxMin, starPxMax, softness } = cloud;

  const onReset = useRestore(
    ['sizeScale', 'starIntensity', 'starPxMin', 'starPxMax', 'softness'].map(
      (key) => `document.look.sprites.cloud.${key}`,
    ),
  );

  return (
    <PanelSection
      title="STAR RENDERING"
      icon={<ParticlesIcon size={14} />}
      onReset={onReset}
      open={open}
      onToggle={() => dispatch(sectionToggled('render'))}
      copyPayload={{
        cloud: { sizeScale, starIntensity, starPxMin, starPxMax, softness },
      }}
    >
      {/* The star-pass block. These are the app's `MilkyWayCloudTuning` knobs,
              over the app's own ranges (`src/layers/milkyWay/tuning/data/milkyWayCloudSliderFields.ts`),
              driving the app's own `milkyWay/sprites/` shaders — so a number read
              off this panel can be typed straight into the app's DebugPanel.
              `Star size` and `Star intensity` keep this tool's narrower ranges:
              they are the two knobs the reference-gallery auto-fit drives. */}
      <PanelSlider
        label="Star size"
        value={cloud.sizeScale}
        min={0.2}
        max={1.1}
        step={0.05}
        onChange={(v) => dispatch(spriteCloudPatched({ sizeScale: v }))}
        path="document.look.sprites.cloud.sizeScale"
      />
      <PanelSlider
        label="Star intensity"
        value={cloud.starIntensity}
        min={0.02}
        max={0.4}
        step={0.01}
        onChange={(v) => dispatch(spriteCloudPatched({ starIntensity: v }))}
        path="document.look.sprites.cloud.starIntensity"
      />
      <PanelSlider
        label="Star px floor"
        value={cloud.starPxMin}
        min={0}
        max={8}
        step={0.25}
        format={(v) => v.toFixed(2)}
        onChange={(v) => dispatch(spriteCloudPatched({ starPxMin: v }))}
        path="document.look.sprites.cloud.starPxMin"
        info="The two px knobs clamp a sprite's on-screen half-extent in pixels of the star target, which the divisor below shrinks — at divisor 2 one unit here is two screen pixels. Softness blends the tight core+glow profile toward a broad Gaussian at equal integral, changing shape without changing emitted light."
      />
      <PanelSlider
        label="Star px cap"
        value={cloud.starPxMax}
        min={1}
        max={256}
        step={1}
        format={(v) => String(Math.round(v))}
        onChange={(v) => dispatch(spriteCloudPatched({ starPxMax: v }))}
        path="document.look.sprites.cloud.starPxMax"
      />
      <PanelSlider
        label="Star softness"
        value={cloud.softness}
        min={0}
        max={1}
        step={0.01}
        format={(v) => v.toFixed(2)}
        onChange={(v) => dispatch(spriteCloudPatched({ softness: v }))}
        path="document.look.sprites.cloud.softness"
      />
    </PanelSection>
  );
}

export default SpriteRenderSection;
