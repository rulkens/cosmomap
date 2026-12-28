import { useEffect, useState } from 'react';

/** True once `on` has held for `after` ms; false the moment it drops. */
export function useLingering(on: boolean, after: number): boolean {
  const [held, setHeld] = useState(false);
  useEffect(() => {
    if (!on) return;
    const timer = setTimeout(() => setHeld(true), after);
    return () => {
      clearTimeout(timer);
      setHeld(false);
    };
  }, [on, after]);
  return held;
}
