import type { ReactNode } from 'react';
import type { RenderSliderGroup } from '../../../@types/data/RenderSliderGroup';
import { useAppDispatch, useAppSelector } from '../../state/hooks';
import { debugPatched } from '../../state/slices/debugSlice';
import {
  fieldQualityPatched,
  lookPatched,
  spriteCloudPatched,
} from '../../state/slices/documentSlice';
import type { RenderSliderSpec } from '../../../@types/data/RenderSliderSpec';
import PanelSlider from '../PanelSlider/PanelSlider';
import PanelGroup from '../PanelGroup/PanelGroup';
import { heldBy } from './utils/heldBy';
import { renderSliderPath } from '../../utils/renderSliderPath';

type RenderSliderGroupsProps = {
  readonly groups: readonly RenderSliderGroup[];
};

/** One `PanelGroup` per table group; each row reads and writes what its `bag` names. */
function RenderSliderGroups({ groups }: RenderSliderGroupsProps): ReactNode {
  const dispatch = useAppDispatch();
  const look = useAppSelector((state) => state.document.look);
  const debug = useAppSelector((state) => state.debug);

  const write = (spec: RenderSliderSpec, v: number): void => {
    const patch = { [spec.key]: v };
    if (spec.bag === 'debug') dispatch(debugPatched(patch));
    else if (spec.bag === 'fieldQuality') dispatch(fieldQualityPatched(patch));
    else if (spec.bag === 'spriteCloud') dispatch(spriteCloudPatched(patch));
    else {
      const quality = { ...look.map.quality, ...patch };
      dispatch(lookPatched({ map: { ...look.map, quality } }));
    }
  };

  return groups.map((group) => (
    <PanelGroup key={group.title} title={group.title}>
      {group.sliders.map((spec) => {
        const held = heldBy(spec, look, debug);
        return (
          <PanelSlider
            key={spec.key}
            label={spec.label}
            value={spec.log2 ? Math.log2(held) : held}
            min={spec.min}
            max={spec.max}
            step={spec.step}
            format={spec.log2 ? (x) => spec.format(2 ** x) : spec.format}
            onChange={(x) => write(spec, spec.log2 ? 2 ** x : x)}
            path={renderSliderPath(spec)}
            info={spec.info}
          />
        );
      })}
    </PanelGroup>
  ));
}

export default RenderSliderGroups;
