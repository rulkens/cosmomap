/**
 * ControlsPanel — the 340px right column: the model switch, the galaxy, the chosen model's own
 * settings, then the picture and the developer's. A layout shell and the panel grid's parent.
 */
import type { ReactNode } from 'react';
import cx from 'classnames';
import type { MilkyWayFadeReadout } from '../../../@types/engine/MilkyWayFadeReadout';
import type { OrientationDiagnostics } from '../../../@types/engine/OrientationDiagnostics';
import type { ViewPose } from '../../../@types/engine/ViewPose';
import { useAppSelector } from '../../state/hooks';
import { useViewLink } from '../../state/useViewLink';
import DeveloperSection from '../DeveloperSection/DeveloperSection';
import FieldModelSection from '../FieldModelSection/FieldModelSection';
import GalaxySection from '../GalaxySection/GalaxySection';
import MapModelSection from '../MapModelSection/MapModelSection';
import ModelSelect from '../ModelSelect/ModelSelect';
import StructurePanel from '../StructurePanel/StructurePanel';
import SpritesModelSection from '../SpritesModelSection/SpritesModelSection';
import ViewSection from '../ViewSection/ViewSection';
import styles from './ControlsPanel.module.css';

export type ControlsPanelProps = {
  /**
   * Live fade telemetry, prop-drilled from `App` rather than dispatched into
   * the store — the same treatment `perf`/`stats` get, and for the same reason
   * (see `HudProps`): it is engine output on a 10 Hz cadence that exactly one
   * subtree reads.
   */
  readonly fade: MilkyWayFadeReadout | null;
  /** Same treatment, event-driven rather than timed — see `IsmMapSection`'s own readout. */
  readonly orientationDiagnostics: OrientationDiagnostics | null;
  /** Null until the engine is up. */
  readonly getCamera: (() => ViewPose) | null;
};

function ControlsPanel({ fade, orientationDiagnostics, getCamera }: ControlsPanelProps): ReactNode {
  const model = useAppSelector((state) => state.document.look.model);
  const editing = useAppSelector((state) => state.ui.editingStructure);
  const viewLink = useViewLink(getCamera);

  return (
    <div className={cx(styles.root, editing && styles.editing)}>
      <div className={styles.scroll}>
        <ModelSelect />
        <GalaxySection />
        {editing ? (
          <StructurePanel />
        ) : (
          <>
            {model === 'map' && <MapModelSection />}
            {model === 'field' && (
              <FieldModelSection orientationDiagnostics={orientationDiagnostics} />
            )}
            {model === 'sprites' && <SpritesModelSection />}
            <ViewSection viewLink={viewLink} ready={getCamera !== null} />
            <DeveloperSection fade={fade} />
          </>
        )}
      </div>
    </div>
  );
}

export default ControlsPanel;
