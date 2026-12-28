import { useEffect } from 'react';
import { takesKeys } from '../utils/takesKeys';
import { useAppDispatch, useAppSelector } from './hooks';
import { editRedone, editUndone } from './slices/documentSlice';

/** Cmd+Z and Shift+Cmd+Z over the open galaxy's edits; the curve editor has its own keys. */
export function useUndoKeys(): void {
  const dispatch = useAppDispatch();
  const editing = useAppSelector((state) => state.ui.editingStructure);

  useEffect(() => {
    if (editing) return;
    const press = (e: KeyboardEvent): void => {
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 'z' || takesKeys(e.target)) return;
      e.preventDefault();
      dispatch(e.shiftKey ? editRedone() : editUndone());
    };
    window.addEventListener('keydown', press);
    return () => window.removeEventListener('keydown', press);
  }, [dispatch, editing]);
}
