/**
 * Camera selectors — the single read seam for the RTK camera slice. Every
 * selector is `RootState`-scoped, so the same function serves both the React side
 * (`useAppSelector`) and the engine side (`selector(store.getState())`).
 */

import { cameraRoute } from '../../store/constants';
import { isWorldArm } from '../../services/engine/camera/arms/world/isWorldArm';
import { selectGestureHeld } from '../input/selectors';
import type { ClipOwner } from '../../@types/animation/ClipOwner';
import type { RootState } from '../../store/types';
import type { CameraIntentState } from '../../@types/camera/orbitCamera/CameraIntentState';
import type { CameraTuning } from '../../@types/camera/orbitCamera/CameraTuning';
import type { FramedCameraPose } from '../../@types/camera/pose/FramedCameraPose';

const selectCameraIntent = (state: RootState): CameraIntentState => state[cameraRoute].intent;

export const selectCameraTuning = (state: RootState): CameraTuning =>
  selectCameraIntent(state).tuning;

// The live pose, for readers that need it off Redux rather than from the engine
// handle's 4 Hz debug snapshot — which carries `distanceMpc` alone and drops
// target/yaw/pitch, so it cannot serve a pose the caller means to keep.
export const selectCameraBase = (state: RootState): FramedCameraPose =>
  selectCameraIntent(state).base;

/** The committed lens in radians; a playing `fov` clip draws its own over it. */
export const selectFovYRad = (state: RootState): number => selectCameraIntent(state).fovYRad;

/** Switch and rate together, for a caller that puts them back as they were. */
export const selectAutoRotateIntent = (state: RootState): CameraIntentState['autoRotate'] =>
  selectCameraIntent(state).autoRotate;

export const selectAutoRotate = (state: RootState): boolean => selectAutoRotateIntent(state).active;

export const selectAutoRotateRate = (state: RootState): number =>
  selectAutoRotateIntent(state).rate;

// Camera term of the loop-continuation predicate (spec §4). The auto-rotate term
// carries the same arm gate as the driver it stands for: in a body arm the flag is
// stored intent with nothing acting on it, and an ungated term would pin the loop
// at 60 fps. A held gesture is NOT gated — the surface controller is a gesture driver.
export const selectCameraActive = (state: RootState): boolean => {
  const c = selectCameraIntent(state);
  return (
    c.clip !== null ||
    selectGestureHeld(state) ||
    c.tween !== null ||
    (c.autoRotate.active && isWorldArm(c.base)) ||
    c.frameTween !== null
  );
};

export const selectClip = (state: RootState): CameraIntentState['clip'] =>
  selectCameraIntent(state).clip;

export const selectClipActive = (state: RootState): boolean =>
  selectCameraIntent(state).clip !== null;

/** Who started the playing clip; null with none. */
export const selectClipOwner = (state: RootState): ClipOwner | null =>
  selectCameraIntent(state).clip?.by ?? null;
