import { useCallback, useEffect, useRef } from 'react';
import { STRUCTURE_ACTIONS } from '../../../../../galaxy-editor/components/StructureToolbar/data/structureActions.constant';
import { useStructureKeys } from '../../../../../galaxy-editor/components/StructureToolbar/hooks/useStructureKeys';
import { actionForKey } from '../../../../../galaxy-editor/components/StructureToolbar/utils/actionForKey';
import type { DiscProjection } from '../../../../../galaxy-editor/@types/DiscProjection';
import type { StructureAction } from '../../../../../galaxy-editor/@types/StructureAction';
import { pickedCurve } from '../../../../../galaxy-editor/edit/pickedCurve';
import type { GalaxyEngineHandle } from '../../../../@types/engine/GalaxyEngineHandle';
import { faceOnPose } from '../../../structure/faceOnPose';
import { useAppStore } from '../../../state/hooks';
import { runStructureAction } from '../../../state/structure/runStructureAction';
import { structureSnapshotOf } from '../../../state/structure/structureSnapshotOf';
import { useStructureDrag } from './useStructureDrag';

/** The picture and the panel over it: there Tab hides the lines rather than moving the focus. */
const inPicture = (target: EventTarget | null): boolean =>
  target instanceof HTMLCanvasElement || target instanceof SVGElement;

/** The drag, the keys and the actions of one visit to the structure mode. */
export function useStructureSession(
  projection: DiscProjection | null,
  engine: GalaxyEngineHandle | null,
) {
  const store = useAppStore();
  const drag = useStructureDrag();
  const pointer = useRef<{ x: number; y: number; over: boolean } | null>(null);
  const latest = useRef({ projection, engine });
  useEffect(() => {
    latest.current = { projection, engine };
  });

  useEffect(() => {
    const move = (e: PointerEvent): void => {
      const over = inPicture(e.target);
      // Off the picture the last place on the disc stands, for a button to use.
      if (over) pointer.current = { x: e.clientX, y: e.clientY, over };
      else if (pointer.current) pointer.current.over = false;
    };
    window.addEventListener('pointermove', move);
    return () => window.removeEventListener('pointermove', move);
  }, []);

  const run = useCallback(
    (action: StructureAction, step?: string): boolean =>
      runStructureAction(
        action,
        store,
        {
          cursor: () => {
            const at = pointer.current;
            const { projection } = latest.current;
            const snapshot = structureSnapshotOf(store.getState());
            if (!at || !projection || !snapshot) return null;
            // By the picked curve, so that a folded disc gives the sheet it lies on.
            const curve = pickedCurve(snapshot.drawing, snapshot.editing)?.curve;
            const near = curve?.nodes[Math.floor(curve.nodes.length / 2)];
            return projection.fromScreen(at.x, at.y, near ?? { angle: 0, radius: 0.5 });
          },
          projection: () => latest.current.projection,
          drag,
          faceOn: () => {
            const { engine } = latest.current;
            if (engine) engine.setView(faceOnPose(engine.getCamera()));
          },
        },
        step,
      ),
    [store, drag],
  );
  // Counts the keys let go: a held key's repeats share a step, the next press does not.
  const press = useRef(0);
  const onKey = useCallback(
    (e: KeyboardEvent): boolean => {
      const action = actionForKey(STRUCTURE_ACTIONS, e);
      return action ? run(action, `key:${action.id}:${press.current}`) : false;
    },
    [run],
  );
  const canHide = useCallback(
    () => pointer.current?.over === true || document.activeElement === document.body,
    [],
  );
  const release = useCallback(() => void press.current++, []);
  useStructureKeys(onKey, canHide, release);
  return { drag, run };
}
