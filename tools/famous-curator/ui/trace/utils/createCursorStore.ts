import type { DiscMark } from '../../../../../src/@types/galaxy/edit/DiscMark';

/** The mirrored cursor, held outside React so a pointer move re-renders only the crosshairs. */
export function createCursorStore() {
  let at: DiscMark | null = null;
  const listeners = new Set<() => void>();
  return {
    get: (): DiscMark | null => at,
    set: (next: DiscMark): void => {
      at = next;
      listeners.forEach((listener) => listener());
    },
    subscribe: (listener: () => void): (() => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
