import { useMemo } from 'react';
import { shallowEqual } from 'react-redux';
import type { StructureEnv } from '../../../../../src/@types/galaxy/edit/StructureEnv';
import { pruneEditing } from '../../../../../src/utils/galaxy/structure/edit/pruneEditing';
import { drawingOfGalaxy } from '../../structure/drawingOfGalaxy';
import { structureRulesOf } from '../../structure/structureRulesOf';
import { useAppSelector } from '../hooks';

/**
 * What the toolbar and the panel read: the galaxy as it was before a drag in hand, so nothing of
 * them changes, or runs the spur generator, while one is. Null with no galaxy open.
 */
export function useStructureEnv(): StructureEnv | null {
  const galaxy = useAppSelector((s) => s.structure.strokeFrom ?? s.document.galaxy?.now ?? null);
  const editing = useAppSelector((s) => {
    const { pick, tool, draft, draftParent } = s.structure.editing;
    return { pick, tool, draft, draftParent };
  }, shallowEqual);
  const hidden = useAppSelector((s) => s.ui.structureHidden);
  const canUndo = useAppSelector((s) => (s.document.galaxy?.past.length ?? 0) > 0);
  const canRedo = useAppSelector((s) => (s.document.galaxy?.future.length ?? 0) > 0);
  return useMemo(() => {
    if (!galaxy) return null;
    const drawing = drawingOfGalaxy(galaxy);
    return {
      drawing,
      editing: pruneEditing(drawing, { ...editing, hover: null, scrolled: null }),
      canUndo,
      canRedo,
      hidden,
      // Stands for "the pointer has been somewhere": a click takes its real place.
      cursor: { angle: 0, radius: 0 },
      projection: null,
      rules: structureRulesOf(galaxy),
    };
  }, [galaxy, editing, canUndo, canRedo, hidden]);
}
