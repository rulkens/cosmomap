import { useEffect, useState } from 'react';

/** Whole seconds since `startedAt`, ticking while `running`. */
export function useElapsedSeconds(startedAt: number, running: boolean): number {
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    setNow(Date.now());
    if (!running) return;
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, [startedAt, running]);

  return Math.max(0, Math.floor((now - startedAt) / 1000));
}
