import { useRef, useState, type CSSProperties, type ReactNode } from 'react';
import AutoRotateToggle from '@cosmomap/shared/src/components/AutoRotateToggle/AutoRotateToggle';
import CompareToggle from '@cosmomap/shared/src/components/CompareToggle/CompareToggle';
import ControlsRail from '@cosmomap/shared/src/components/ControlsRail/ControlsRail';
import Hud from '@cosmomap/shared/src/components/Hud/Hud';
import type { PerfReport } from '@cosmomap/shared/src/@types/engine/PerfReport';
import { connectEngineBridge } from '../../state/engineBridge';
import { useAppDispatch, useAppSelector, useAppStore } from '../../state/hooks';
import { autoRotateSet, compareSet } from '../../state/slices/uiSlice';
import CompareSectionContainer from '../containers/CompareSectionContainer';
import ImageWipeContainer from '../containers/ImageWipeContainer';
import LookSectionContainer from '../containers/LookSectionContainer';
import RecipePanelContainer from '../containers/RecipePanelContainer';
import ViewSectionContainer from '../containers/ViewSectionContainer';
import Viewport from '../Viewport/Viewport';
import { PANEL_WIDTH_PX } from './data/panelWidthPx.constants';
import type { NebulaEngineHandle } from '../../../@types/engine/NebulaEngineHandle';
import styles from './App.module.css';

function App(): ReactNode {
  const dispatch = useAppDispatch();
  const store = useAppStore();
  const autoRotate = useAppSelector((state) => state.ui.autoRotate);
  const choice = useAppSelector((state) => state.nebula.choice);
  const onScreen = useAppSelector((state) => state.nebula.onScreen);
  const id = useAppSelector((state) => state.nebula.id);
  const error = useAppSelector((state) => state.nebula.error);
  const [perf, setPerf] = useState<PerfReport>({
    frameMs: 0,
    fps: 0,
    passes: [],
    timingEnabled: false,
  });
  const compare = useAppSelector((state) => state.ui.compare);
  const [imageRect, setImageRect] = useState<DOMRectReadOnly | null>(null);
  const disconnect = useRef<(() => void) | null>(null);

  const handleEngine = (engine: NebulaEngineHandle | null): void => {
    disconnect.current?.();
    disconnect.current = null;
    if (!engine) return;
    const unbridge = connectEngineBridge(store, engine);
    const unlisten = engine.onImageRect(setImageRect);
    disconnect.current = () => {
      unbridge();
      unlisten();
    };
  };

  const volume = onScreen === `${id}:${choice}` ? `${choice} volume` : 'loading volume…';

  // Moving the camera drops the image; the toggle then offers it again.
  const comparing = compare && imageRect !== null;

  return (
    <div
      className={styles.root}
      style={{ '--panel-width': `${PANEL_WIDTH_PX}px` } as CSSProperties}
    >
      <Viewport insetRightPx={PANEL_WIDTH_PX} onEngine={handleEngine} onPerf={setPerf} />
      <Hud title="Nebula workbench" perf={perf} badges={error ? [volume, error] : [volume]} />
      <div className={styles.autoRotatePill}>
        <AutoRotateToggle
          playing={autoRotate}
          onToggle={() => dispatch(autoRotateSet(!autoRotate))}
        />
      </div>
      <CompareToggle
        pressed={comparing}
        panelWidthPx={PANEL_WIDTH_PX}
        onToggle={() => dispatch(compareSet(!comparing))}
      >
        {comparing ? 'Hide image' : 'Compare with image'}
      </CompareToggle>
      {comparing && <ImageWipeContainer rect={imageRect} />}
      <RecipePanelContainer />
      <ControlsRail widthPx={PANEL_WIDTH_PX}>
        <LookSectionContainer />
        <ViewSectionContainer />
        <CompareSectionContainer />
      </ControlsRail>
    </div>
  );
}

export default App;
