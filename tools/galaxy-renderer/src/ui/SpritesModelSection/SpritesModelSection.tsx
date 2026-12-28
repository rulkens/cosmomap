import type { ReactNode } from 'react';
import PanelSection from '../PanelSection/PanelSection';
import { classifyHubbleType } from '../../../../../src/services/engine/galaxyGenerator/shared/classifyHubbleType';
import { buildArmSliders } from '../../data/buildArmSliders';
import { buildDustSliders } from '../../data/buildDustSliders';
import { buildPopSliders } from '../../data/buildPopSliders';
import { galaxyParamValues } from '../../data/galaxyParamValues';
import { GLOB_SLIDERS } from '../../data/globSliders';
import { STAR_BUDGET_SLIDERS } from '../../data/starBudgetSliders';
import { useAppDispatch, useAppSelector } from '../../state/hooks';
import { lookPatched } from '../../state/slices/documentSlice';
import { useGalaxyParams } from '../../state/useGalaxyParams';
import { sectionToggled } from '../../state/slices/uiSlice';
import GalaxySliders from '../GalaxySliders/GalaxySliders';
import ShapeGroup from '../ShapeGroup/ShapeGroup';
import SpriteRenderSection from '../SpriteRenderSection/SpriteRenderSection';
import { useRestore } from '../../state/useRestore';
import { useGalaxyParamRestore } from '../../state/useGalaxyParamRestore';
import { allRestores } from '../../utils/allRestores';
import type { GalaxySliderSpec } from '../../../@types/data/GalaxySliderSpec';
import HistogramIcon from '../../../../../src/components/icons/HistogramIcon/HistogramIcon';
import SpiralIcon from '../../../../../src/components/icons/SpiralIcon/SpiralIcon';
import PopulationsIcon from '../../../../../packages/shared/src/components/icons/PopulationsIcon/PopulationsIcon';
import DustIcon from '../../../../../packages/shared/src/components/icons/DustIcon/DustIcon';
import GlobularIcon from '../../../../../packages/shared/src/components/icons/GlobularIcon/GlobularIcon';

const keysOf = (specs: readonly GalaxySliderSpec[]) => specs.map((spec) => spec.key);

/** The sprite model's settings. Sprite dust gates at generation, so it keeps its own pill. */
function SpritesModelSection(): ReactNode {
  const dispatch = useAppDispatch();
  const galaxy = useGalaxyParams();
  const sprites = useAppSelector((state) => state.document.look.sprites);
  const openSections = useAppSelector((state) => state.ui.openSections);
  const restore = useGalaxyParamRestore();
  const restoreDustPass = useRestore(['document.look.sprites.dustEnabled']);
  if (!galaxy) return null;
  const category = classifyHubbleType(galaxy.type);
  const armSliders = buildArmSliders(category);
  const popSliders = buildPopSliders(category);
  const dustSliders = buildDustSliders(category);

  return (
    <>
      <ShapeGroup />
      <SpriteRenderSection />
      <PanelSection
        title="STAR BUDGET (TO BE DELETED)"
        icon={<HistogramIcon size={14} />}
        onReset={restore(keysOf(STAR_BUDGET_SLIDERS))}
        open={openSections.starBudget}
        onToggle={() => dispatch(sectionToggled('starBudget'))}
        copyPayload={{ galaxy: galaxyParamValues(galaxy, STAR_BUDGET_SLIDERS) }}
      >
        {<GalaxySliders specs={STAR_BUDGET_SLIDERS} />}
      </PanelSection>

      {armSliders.length > 0 && (
        <PanelSection
          title="SPIRAL ARMS"
          icon={<SpiralIcon size={14} />}
          onReset={restore(keysOf(armSliders))}
          open={openSections.arms}
          onToggle={() => dispatch(sectionToggled('arms'))}
          copyPayload={{ galaxy: galaxyParamValues(galaxy, armSliders) }}
        >
          <GalaxySliders specs={armSliders} />
        </PanelSection>
      )}

      {popSliders.length > 0 && (
        <PanelSection
          title="POPULATIONS"
          icon={<PopulationsIcon size={14} />}
          onReset={restore(keysOf(popSliders))}
          open={openSections.pop}
          onToggle={() => dispatch(sectionToggled('pop'))}
          copyPayload={{ galaxy: galaxyParamValues(galaxy, popSliders) }}
        >
          <GalaxySliders specs={popSliders} />
        </PanelSection>
      )}

      {/* The pill gates the sprite generator's dust output (see the gate in
              `engineBridge.ts`), not this section's sliders — they stay live so
              legacy values can still be dialled and compared while off. */}
      {dustSliders.length > 0 && (
        <PanelSection
          title="DUST (LEGACY)"
          icon={<DustIcon size={14} />}
          onReset={allRestores(restore(keysOf(dustSliders)), restoreDustPass)}
          open={openSections.dust}
          onToggle={() => dispatch(sectionToggled('dust'))}
          headerToggle={sprites.dustEnabled}
          onHeaderToggleChange={(dustEnabled) =>
            dispatch(lookPatched({ sprites: { ...sprites, dustEnabled } }))
          }
          copyPayload={{
            galaxy: galaxyParamValues(galaxy, dustSliders),
            sprites: { dustEnabled: sprites.dustEnabled },
          }}
        >
          <GalaxySliders specs={dustSliders} />
        </PanelSection>
      )}

      {/* Sprite-generated clusters, not analytic: the legacy model's own
              globular population. */}
      <PanelSection
        title="GLOBULAR CLUSTERS"
        icon={<GlobularIcon size={14} />}
        onReset={restore(keysOf(GLOB_SLIDERS))}
        open={openSections.glob}
        onToggle={() => dispatch(sectionToggled('glob'))}
        copyPayload={{ galaxy: galaxyParamValues(galaxy, GLOB_SLIDERS) }}
      >
        <GalaxySliders specs={GLOB_SLIDERS} />
      </PanelSection>
    </>
  );
}

export default SpritesModelSection;
