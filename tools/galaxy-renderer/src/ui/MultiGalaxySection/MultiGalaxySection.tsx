/**
 * MultiGalaxySection — the background-scatter perf test. It reads and writes the `extras` slice
 * itself: debouncing the count slider's ticks is `engineBridge`'s job.
 */
import type { ReactNode } from 'react';
import ToolButton from '../../../../../packages/shared/src/components/common/ToolButton/ToolButton';
import DiceIcon from '../../../../../packages/shared/src/components/icons/DiceIcon/DiceIcon';
import { useAppDispatch, useAppSelector } from '../../state/hooks';
import { extrasToggled, extrasCountSet, extrasRegenerated } from '../../state/slices/extrasSlice';
import PanelSlider from '../PanelSlider/PanelSlider';
import { sectionToggled } from '../../state/slices/uiSlice';
import PanelSection from '../PanelSection/PanelSection';
import ToggleRow from '../ToggleRow/ToggleRow';
import styles from './MultiGalaxySection.module.css';
import { EXTRAS_COUNT_RANGE } from '../../data/extrasCountRange.constants';
import { useRestore } from '../../state/useRestore';
import GalaxiesIcon from '../../../../../packages/shared/src/components/icons/GalaxiesIcon/GalaxiesIcon';

function MultiGalaxySection(): ReactNode {
  const dispatch = useAppDispatch();
  const extras = useAppSelector((state) => state.extras);
  const open = useAppSelector((state) => state.ui.openSections.multi);

  const onReset = useRestore(['extras.enabled', 'extras.count']);

  return (
    <PanelSection
      title="MULTIPLE GALAXIES"
      icon={<GalaxiesIcon size={14} />}
      onReset={onReset}
      open={open}
      variant="nested"
      onToggle={() => dispatch(sectionToggled('multi'))}
      // `regenNonce` is a reroll trigger, not a value: the preset wire format drops it too.
      copyPayload={{ extras: { enabled: extras.enabled, count: extras.count } }}
    >
      <div className={styles.root}>
        <ToggleRow
          label="Background galaxies"
          info="A performance test: random galaxies of 40 to 200 thousand stars around this one. Zoom out to see them and watch the frame rate."
          path="extras.enabled"
          checked={extras.enabled}
          onChange={(enabled) => dispatch(extrasToggled(enabled))}
        />

        {extras.enabled && (
          <div className={styles.body}>
            <PanelSlider
              label="Distant galaxies"
              value={extras.count}
              {...EXTRAS_COUNT_RANGE}
              step={1}
              format={(v) => String(Math.round(v))}
              onChange={(v) => dispatch(extrasCountSet(Math.round(v)))}
              path="extras.count"
            />
            <ToolButton
              label="Regenerate distant galaxies"
              text="Regenerate distant galaxies"
              icon={<DiceIcon size={14} />}
              onClick={() => dispatch(extrasRegenerated())}
            />
          </div>
        )}
      </div>
    </PanelSection>
  );
}

export default MultiGalaxySection;
