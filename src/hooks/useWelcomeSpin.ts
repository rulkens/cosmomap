import { useEffect } from 'react';
import { SLOW_SPIN_RATE } from '../data/camera/slowSpinRate.constants';
import { setAutoRotate } from '../state/camera/cameraIntentSlice';
import { useAppDispatch, useAppStore } from '../store/hooks';
import { useIsMobile } from './useIsMobile';

/**
 * Turns the view slowly while `active`, then puts the earlier `autoRotate` back.
 * @note Never on a phone, where redrawing the turning Earth every frame is too heavy, nor with
 * reduced motion.
 */
export function useWelcomeSpin(active: boolean): void {
  const dispatch = useAppDispatch();
  const store = useAppStore();
  const isMobile = useIsMobile();

  useEffect(() => {
    if (!active || isMobile) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const earlier = store.getState().camera.intent.autoRotate;
    dispatch(setAutoRotate({ active: true, rate: SLOW_SPIN_RATE }));
    return () => void dispatch(setAutoRotate(earlier));
  }, [active, isMobile, store, dispatch]);
}
