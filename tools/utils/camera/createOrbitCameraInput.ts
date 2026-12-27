import type { Vec3 } from '../../../packages/shared/src/@types/math/Vec3';
import type { OrbitCameraInput } from '../../@types/camera/OrbitCameraInput';
import type { OrbitCameraInputOptions } from '../../@types/camera/OrbitCameraInputOptions';
import type { OrbitCameraView } from '../../@types/camera/OrbitCameraView';
import type { ViewPose } from '../../@types/camera/ViewPose';
import { exponentialZoomDistance } from './exponentialZoomDistance';
import { orbitDragDelta } from './orbitDragDelta';
import { lensShift } from './lensShift';
import { orbitEye } from './orbitEye';
import { panAxes } from './panAxes';

/**
 * The orbit camera of one bench canvas and the pointer and wheel input that drives it, together
 * because every field is written by a handler and read by the frame loop a tick later.
 *
 * `update` takes `now` rather than reading the clock, which makes the idle gate reachable from a
 * test. The handlers do call `performance.now()`: a real event has a real time to report.
 */
export function createOrbitCameraInput(
  canvas: HTMLCanvasElement,
  options: OrbitCameraInputOptions,
): OrbitCameraInput {
  // ---- camera state (orbit) ----
  const { start, minDist, maxDist } = options;
  // Copied: a pan writes into the target.
  const target: Vec3 = start.target ? [...start.target] : [0, 0, 0];
  const cam = { az: start.az, el: start.el, dist: start.dist, target, fov: options.fovRad };
  const camAnim = { az: cam.az, el: cam.el, dist: cam.dist }; // damped shadow copy
  let autoRotate = options.autoRotate;
  let panRate = options.panRate;
  let insetL = 0;
  let insetR = 0; // CSS px occupied by side panels (for off-center framing)
  let lastInteract = performance.now();

  // ---- input ----
  let dragging = false;
  let panning = false;
  let lx = 0;
  let ly = 0;
  const onDown = (e: PointerEvent): void => {
    dragging = true;
    panning = e.button === 2 || e.button === 1;
    lx = e.clientX;
    ly = e.clientY;
    lastInteract = performance.now();
    canvas.setPointerCapture?.(e.pointerId);
  };
  const onMove = (e: PointerEvent): void => {
    if (!dragging) return;
    if (panning) {
      // Right/middle-drag pans: shift the orbit target along the camera's right & up axes.
      const { right, up } = panAxes(camAnim.az, camAnim.el);
      const s = camAnim.dist * panRate; // screen-constant pan speed
      const dx = (e.clientX - lx) * s;
      const dy = (e.clientY - ly) * s;
      for (let i = 0; i < 3; i++) cam.target[i] = cam.target[i]! + (-right[i]! * dx + up[i]! * dy);
    } else {
      const { dYaw, dPitch } = orbitDragDelta(e.clientX - lx, e.clientY - ly, options.dragRate);
      cam.az += dYaw;
      cam.el += dPitch;
      cam.el = Math.max(-1.5, Math.min(1.5, cam.el));
    }
    lx = e.clientX;
    ly = e.clientY;
    lastInteract = performance.now();
  };
  const onUp = (): void => {
    dragging = false;
    panning = false;
    lastInteract = performance.now();
  };
  const onWheel = (e: WheelEvent): void => {
    e.preventDefault();
    // Exponential, so a notch is a constant RATIO: the only zoom that behaves the same at
    // the far limit and the near one.
    cam.dist = exponentialZoomDistance(cam.dist, e.deltaY, options.zoomRate);
    cam.dist = Math.max(minDist, Math.min(maxDist, cam.dist));
    lastInteract = performance.now();
  };
  const onContextMenu = (e: Event): void => e.preventDefault(); // allow right-drag to pan
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  canvas.addEventListener('wheel', onWheel, { passive: false });
  canvas.addEventListener('contextmenu', onContextMenu);

  return {
    update(dt: number, now: number): OrbitCameraView {
      if (autoRotate && now - lastInteract > 2500 && !dragging) cam.az += dt * options.spinRate;
      const k = Math.min(1, dt * 10);
      camAnim.az += (cam.az - camAnim.az) * k;
      camAnim.el += (cam.el - camAnim.el) * k;
      camAnim.dist += (cam.dist - camAnim.dist) * k;

      return {
        eye: orbitEye(camAnim.az, camAnim.el, camAnim.dist, cam.target),
        target: cam.target,
        fov: cam.fov,
        dist: camAnim.dist,
      };
    },

    setView(pose: Partial<ViewPose>, snap = false): void {
      if (pose.az != null) cam.az = pose.az;
      if (pose.el != null) cam.el = pose.el;
      if (pose.dist != null) cam.dist = pose.dist;
      if (pose.target != null) cam.target = [pose.target[0], pose.target[1], pose.target[2]];
      if (snap) Object.assign(camAnim, { az: cam.az, el: cam.el, dist: cam.dist });
      lastInteract = performance.now();
    },

    setAutoRotate(on: boolean): void {
      autoRotate = on;
      // Both halves make the toggle immediate. Starting clears the idle gate in
      // `update`: that gate exists so the spin does not fight a live drag, not
      // to delay a deliberate button press, and a press right after a drag would
      // otherwise sit still for 2.5 s. Stopping snaps the damped shadow onto the
      // live angle — while rotating, `camAnim.az` trails `cam.az` by a constant
      // offset, and letting that offset unwind reads as a coast after the button
      // already said stop.
      if (on) lastInteract = Number.NEGATIVE_INFINITY;
      else camAnim.az = cam.az;
    },

    setPanRate(rate: number): void {
      panRate = rate;
    },

    setInsets(left: number, right: number): void {
      insetL = left || 0;
      insetR = right || 0;
    },

    getCamera: (): ViewPose => ({
      az: cam.az,
      el: cam.el,
      dist: cam.dist,
      target: [cam.target[0], cam.target[1], cam.target[2]],
    }),

    shiftX: (clientWidthPx: number): number => lensShift(insetL, insetR, clientWidthPx),

    dispose(): void {
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('contextmenu', onContextMenu);
    },
  };
}
