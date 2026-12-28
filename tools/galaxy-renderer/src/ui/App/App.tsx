/**
 * App — the Galaxy Renderer's outer shell: the fullscreen `Viewport`, the
 * always-on `Hud` + `ControlsPanel`, and the toggleable `ComparePanel`
 * validation panel.
 *
 * The one imperative wire this component owns: `Viewport.onEngine` hands
 * back the live `GalaxyEngineHandle`, and `connectEngineBridge` is the ONLY
 * place that handle gets attached to the store. `handleEngine` disconnects
 * the previous bridge before attaching a new one, so tearing the bridge down
 * on engine loss needs no separate effect here.
 *
 * `perf`/`stats` are engine telemetry, not app state — they live in local
 * `useState` and feed `Hud` directly, never the store.
 */
import { useRef, useState, type ReactNode } from 'react';
import cx from 'classnames';
import type { GalaxyEngineHandle } from '../../../@types/engine/GalaxyEngineHandle';
import type { EngineStats } from '../../../@types/engine/EngineStats';
import type { MilkyWayFadeReadout } from '../../../@types/engine/MilkyWayFadeReadout';
import type { OrientationDiagnostics } from '../../../@types/engine/OrientationDiagnostics';
import type { PerfReport } from '../../../@types/engine/PerfReport';
import { useAppDispatch, useAppSelector, useAppStore } from '../../state/hooks';
import { connectEngineBridge } from '../../state/engineBridge';
import { parseViewParam } from '../../engine/camera/utils/parseViewParam';
import { comparePanelToggled } from '../../state/slices/compareSlice';
import { autoRotateSet } from '../../state/slices/uiSlice';
import AutoRotateToggle from '../../../../../src/components/AutoRotateToggle/AutoRotateToggle';
import Viewport from '../Viewport/Viewport';
import Hud from '../Hud/Hud';
import ComparePanel from '../ComparePanel/ComparePanel';
import ControlsPanel from '../ControlsPanel/ControlsPanel';
import StructureModeContainer from '../StructureModeContainer/StructureModeContainer';
import { useUndoKeys } from '../../state/useUndoKeys';
import styles from './App.module.css';

const NO_STATS: EngineStats = { stars: 0, dust: 0 };
// Pre-first-report placeholder. `timingEnabled: false` here only means "no
// report yet"; the engine's first `onPerf` carries the real gate state.
const NO_PERF: PerfReport = {
  frameMs: 0,
  fps: 0,
  passes: [],
  timingEnabled: false,
  readout: { light: 0, dust: null, pending: false },
};

function App(): ReactNode {
  const dispatch = useAppDispatch();
  const store = useAppStore();
  const compareOpen = useAppSelector((state) => state.compare.open);
  const autoRotate = useAppSelector((state) => state.ui.autoRotate);
  // The photo matcher fits Field's and Sprites' knobs.
  const matcher = useAppSelector((state) => state.document.look.model !== 'map');

  useUndoKeys();

  const [engine, setEngine] = useState<GalaxyEngineHandle | null>(null);
  const [perf, setPerf] = useState<PerfReport>(NO_PERF);
  const [stats, setStats] = useState<EngineStats>(NO_STATS);
  // Null until the engine's first report, which `FadeSection` renders as em
  // dashes — a zeroed placeholder would read as a real "alpha 0.000" instead.
  const [fade, setFade] = useState<MilkyWayFadeReadout | null>(null);
  // Same null-until-first-report treatment, for the same reason — see
  // `IsmMapSection`'s own readout.
  const [orientationDiagnostics, setOrientationDiagnostics] =
    useState<OrientationDiagnostics | null>(null);
  const disconnectRef = useRef<(() => void) | null>(null);

  const handleEngine = (next: GalaxyEngineHandle | null): void => {
    disconnectRef.current?.();
    const linkedView = parseViewParam(window.location.search) !== null;
    disconnectRef.current = next ? connectEngineBridge(store, next, { linkedView }) : null;
    setEngine(next);
  };

  return (
    <div className={styles.root}>
      <Viewport
        onEngine={handleEngine}
        onPerf={setPerf}
        onStats={setStats}
        onFade={setFade}
        onOrientationDiagnostics={setOrientationDiagnostics}
      />
      <StructureModeContainer engine={engine} pending={perf.readout.pending} />
      <Hud perf={perf} stars={stats.stars} dust={stats.dust} />
      <div className={styles.autoRotatePill}>
        <AutoRotateToggle
          playing={autoRotate}
          onToggle={() => dispatch(autoRotateSet(!autoRotate))}
        />
      </div>
      {matcher && (
        <>
          <button
            type="button"
            className={cx(styles.compareToggle, compareOpen && styles.compareToggleActive)}
            onClick={() => dispatch(comparePanelToggled())}
          >
            <span aria-hidden>◧</span> {compareOpen ? 'Hide reference' : 'Compare vs. real'}
          </button>
          {compareOpen && <ComparePanel engine={engine} />}
        </>
      )}
      <ControlsPanel
        getCamera={engine?.getCamera ?? null}
        fade={fade}
        orientationDiagnostics={orientationDiagnostics}
      />
    </div>
  );
}

export default App;
