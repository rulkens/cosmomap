import { useRef, useState, type CSSProperties, type ReactNode } from 'react';
import AutoRotateToggle from '@cosmomap/shared/src/components/AutoRotateToggle/AutoRotateToggle';
import Hud from '@cosmomap/shared/src/components/Hud/Hud';
import type { PerfReport } from '@cosmomap/shared/src/@types/engine/PerfReport';
import { connectEngineBridge } from '../../state/engineBridge';
import { useAppDispatch, useAppSelector, useAppStore } from '../../state/hooks';
import { autoRotateSet } from '../../state/slices/uiSlice';
import LookSectionContainer from '../containers/LookSectionContainer';
import ViewSectionContainer from '../containers/ViewSectionContainer';
import ControlsPanel from '../ControlsPanel/ControlsPanel';
import Viewport from '../Viewport/Viewport';
import { PANEL_WIDTH_PX } from './data/panelWidthPx.constant';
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
  const disconnect = useRef<(() => void) | null>(null);

  const handleEngine = (engine: NebulaEngineHandle | null): void => {
    disconnect.current?.();
    disconnect.current = engine ? connectEngineBridge(store, engine) : null;
  };

  const volume = onScreen === `${id}:${choice}` ? `${choice} volume` : 'loading volume…';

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
      <ControlsPanel widthPx={PANEL_WIDTH_PX}>
        <LookSectionContainer />
        <ViewSectionContainer />
      </ControlsPanel>
    </div>
  );
}

export default App;
