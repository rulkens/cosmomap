/** StructureMode — the picture's side of the mode: the lines over the galaxy and the tool strip. */
import { useEffect, useMemo, type ReactNode } from 'react';
import StructureKeyHelp from '../../../../galaxy-editor/components/StructureKeyHelp/StructureKeyHelp';
import { STRUCTURE_ACTIONS } from '../../../../galaxy-editor/components/StructureToolbar/data/structureActions.constant';
import { keyHelpRows } from '../../../../galaxy-editor/components/StructureToolbar/utils/keyHelpRows';
import StructureToolbar from '../../../../galaxy-editor/components/StructureToolbar/StructureToolbar';
import ToolButton from '../../../../../packages/shared/src/components/common/ToolButton/ToolButton';
import CheckIcon from '../../../../../src/components/icons/CheckIcon/CheckIcon';
import type { GalaxyEngineHandle } from '../../../@types/engine/GalaxyEngineHandle';
import { useAppDispatch, useAppSelector } from '../../state/hooks';
import { tiltedSet } from '../../state/slices/structureSlice';
import { editingStructureSet } from '../../state/slices/uiSlice';
import { useStructureEnv } from '../../state/structure/useStructureEnv';
import { useDocumentGeometry } from '../../state/useDocumentGeometry';
import { discProjection } from '../../structure/discProjection';
import StructureSvg from '../StructureSvg/StructureSvg';
import { useLingering } from './hooks/useLingering';
import { useStructureSession } from './hooks/useStructureSession';
import { useViewFrame } from './hooks/useViewFrame';
import styles from './StructureMode.module.css';

/** A wait shorter than this needs no indicator. */
const QUIET_MS = 1000;

/** After the editor's own rows: Esc's last step here, and the gestures the camera keeps. */
const WORKBENCH_HELP = [
  ['esc', 'Leave the mode, with nothing picked'],
  ['drag elsewhere', 'Turn the camera'],
  ['scroll elsewhere', 'Zoom'],
] as const;

const FINISH = STRUCTURE_ACTIONS.find((a) => a.id === 'finish')!;

export type StructureModeProps = {
  readonly engine: GalaxyEngineHandle | null;
  /** The engine is still building the picture. */
  readonly pending: boolean;
};

function StructureMode({ engine, pending }: StructureModeProps): ReactNode {
  const dispatch = useAppDispatch();
  const galaxy = useAppSelector((s) => s.document.galaxy?.now ?? null);
  const geometry = useDocumentGeometry();
  const frame = useViewFrame(engine?.getViewProj ?? null, true);
  const projection = useMemo(
    () => (geometry && frame ? discProjection(geometry, frame) : null),
    [geometry, frame],
  );
  const tilted = useMemo(() => {
    const middle = projection?.toScreen(0, 0);
    return !!middle && !projection!.fromScreen(...middle, { angle: 0, radius: 0 });
  }, [projection]);
  useEffect(() => {
    dispatch(tiltedSet(tilted));
  }, [dispatch, tilted]);
  const { drag, run } = useStructureSession(projection, engine);
  const env = useStructureEnv();
  const updating = useLingering(pending, QUIET_MS);
  const keys = useMemo(
    () => (env ? [...keyHelpRows(STRUCTURE_ACTIONS, env), ...WORKBENCH_HELP] : []),
    [env],
  );

  return (
    <>
      {galaxy && projection && frame && (
        <StructureSvg
          galaxy={galaxy}
          projection={projection}
          width={frame.width}
          height={frame.height}
          drag={drag}
        />
      )}
      {env && (
        <div className={styles.strip}>
          <StructureToolbar
            env={env}
            ready={projection !== null}
            blocked={tilted ? 'Tilt the view to edit' : undefined}
            tipSide="left"
            onAction={run}
            extra={
              <>
                <span className={styles.done}>
                  <ToolButton
                    strip="left"
                    align="start"
                    label="Done"
                    icon={<CheckIcon size={16} />}
                    onClick={() => dispatch(editingStructureSet(false))}
                  />
                </span>
                <span className={styles.help}>
                  <StructureKeyHelp rows={keys} />
                </span>
                {/* Holds its cell while there is nothing to finish, so no button moves. */}
                <span className={env.editing.draft.length > 1 ? undefined : styles.idle}>
                  <ToolButton
                    strip="left"
                    align="start"
                    label={FINISH.label}
                    keys="↵"
                    icon={<CheckIcon size={16} />}
                    onClick={() => run(FINISH)}
                  />
                </span>
              </>
            }
          />
        </div>
      )}
      {updating && <p className={styles.updating}>Updating the picture</p>}
    </>
  );
}

export default StructureMode;
