import { useEffect, type RefObject } from 'react';

const FOCUSABLE = 'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])';

/**
 * The keyboard half of a modal layer over the app: focus
 * moves in and back out, Tab stays inside, Esc dismisses, and no key reaches the
 * global shortcuts underneath. `active` is false for a layer standing behind
 * another one.
 */
export function useModalKeyboard(
  ref: RefObject<HTMLElement | null>,
  active: boolean,
  onDismiss: () => void,
): void {
  // Declared first, so it reads the focus before the effect below moves it.
  useEffect(() => {
    const before = document.activeElement;
    return () => {
      if (before instanceof HTMLElement && before.isConnected) before.focus();
    };
  }, []);

  useEffect(() => {
    const root = ref.current;
    if (!active || !root) return;
    if (!root.contains(document.activeElement)) root.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      // Window capture runs before hotkeys-js, which listens on `document` and
      // would act underneath (and swallow Tab).
      e.stopPropagation();
      if (e.key === 'Escape') {
        e.preventDefault();
        onDismiss();
        return;
      }
      if (e.key !== 'Tab') return;
      const items = Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE));
      const edge = e.shiftKey ? items[0] : items[items.length - 1];
      const current = document.activeElement;
      if (current === edge || current === root || !root.contains(current)) {
        e.preventDefault();
        items[e.shiftKey ? items.length - 1 : 0]?.focus();
      }
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [ref, active, onDismiss]);
}
