import { useEffect, useRef } from 'react';
import { nearestScreenLine } from '../../../structure/nearestScreenLine';

/** Px from a line within which the pointer is on it. */
const PICK_REACH = 10;
/** Px a press may travel and still be a click; past it the camera was being turned. */
const CLICK_SLOP = 4;

/**
 * The line under the pointer and under a click, as an index into `lines`, or -1. Heard on the
 * window over the canvas, so the camera still gets every press.
 */
export function useCanvasPick(
  lines: () => Parameters<typeof nearestScreenLine>[0],
  onPick: (index: number, at: readonly [number, number]) => void,
  onHover: (index: number) => void,
): void {
  const latest = useRef({ lines, onPick, onHover });
  useEffect(() => {
    latest.current = { lines, onPick, onHover };
  });

  useEffect(() => {
    let down: readonly [number, number] | null = null;
    const under = (at: readonly [number, number]): number =>
      nearestScreenLine(latest.current.lines(), at, PICK_REACH);
    const press = (e: PointerEvent): void => {
      down =
        e.button === 0 && e.target instanceof HTMLCanvasElement ? [e.clientX, e.clientY] : null;
    };
    const release = (e: PointerEvent): void => {
      if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > CLICK_SLOP) return;
      down = null;
      const at = [e.clientX, e.clientY] as const;
      latest.current.onPick(under(at), at);
    };
    const move = (e: PointerEvent): void => {
      // A held button is a drag, which lights nothing.
      if (e.buttons || !(e.target instanceof HTMLCanvasElement)) return;
      latest.current.onHover(under([e.clientX, e.clientY]));
    };
    window.addEventListener('pointerdown', press);
    window.addEventListener('pointerup', release);
    window.addEventListener('pointermove', move);
    return () => {
      window.removeEventListener('pointerdown', press);
      window.removeEventListener('pointerup', release);
      window.removeEventListener('pointermove', move);
    };
  }, []);
}
