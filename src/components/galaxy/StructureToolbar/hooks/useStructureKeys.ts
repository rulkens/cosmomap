import { useEffect } from 'react';
import { isHideDrawingKey } from '../../../../utils/input/isHideDrawingKey';

const PRESSED = 'button, a[href], summary, select, [role="slider"]';
const STEPPED = 'input[type="range"], select, [role="separator"], [role="slider"]';

/**
 * The window's key presses for the editor: `run` returns false for a key it does not use, and
 * `canHide` is false where Tab has nothing to hide and moves focus as usual. Both must be stable.
 */
export function useStructureKeys(run: (e: KeyboardEvent) => boolean, canHide: () => boolean): void {
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.target instanceof HTMLInputElement && e.target.type !== 'checkbox') {
        if (e.target.type !== 'range') return;
      }
      if (e.key === 'Tab') {
        if (!canHide() || !isHideDrawingKey(e)) return;
        e.preventDefault();
        if (!e.repeat) run(e);
        return;
      }
      // A focused control keeps the keys it acts on itself.
      const owns = e.key === 'Enter' ? PRESSED : e.key.startsWith('Arrow') ? STEPPED : null;
      if (owns && (e.target as Element).closest?.(owns)) return;
      if (run(e)) e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [run, canHide]);
}
