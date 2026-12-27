import { useCallback, useEffect, useRef } from 'react';
import { STRUCTURE_ACTIONS } from '../../../../../../src/components/galaxy/StructureToolbar/data/structureActions.constants';
import { useStructureKeys } from '../../../../../../src/components/galaxy/StructureToolbar/hooks/useStructureKeys';
import { actionForKey } from '../../../../../../src/components/galaxy/StructureToolbar/utils/actionForKey';
import type { DiscProjection } from '../../../../../../src/@types/galaxy/edit/DiscProjection';
import type { StructureAction } from '../../../../../../src/@types/galaxy/edit/StructureAction';
import { pickedCurve } from '../../../../../../src/utils/galaxy/structure/edit/pickedCurve';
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
    (action: StructureAction): boolean =>
      runStructureAction(action, store, {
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
      }),
    [store, drag],
  );
  const onKey = useCallback(
    (e: KeyboardEvent): boolean => {
      const action = actionForKey(STRUCTURE_ACTIONS, e);
      return action ? run(action) : false;
    },
    [run],
  );
  const canHide = useCallback(
    () => pointer.current?.over === true || document.activeElement === document.body,
    [],
  );
  useStructureKeys(onKey, canHide);
  return { drag, run };
}
