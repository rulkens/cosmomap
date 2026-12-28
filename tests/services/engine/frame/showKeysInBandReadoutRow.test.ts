import { describe, expect, it, vi } from 'vitest';
import type { UnknownAction } from '@reduxjs/toolkit';

import { showKeysInBandReadoutRow } from '../../../../src/services/engine/frame/readouts/showKeysInBandReadoutRow';
import { deriveBodyStates } from '../../../../src/services/engine/frame/deriveBodyStates';
import { APP_VISIBILITY_REGISTRY } from '../../../../src/compositions/appVisibility';
import { LIGHT_TIME_SPHERES } from '../../../../src/layers/lightTime/spheres/data/lightTimeSpheres';
import { createAppStore } from '../../../../src/store/createAppStore';
import { CONST_J2000 } from '../../../../src/data/time/constJ2000';
import { SCENE_EARTH } from '../../../../src/data/bodies/sceneEarth';
import { SCALE_UNITS } from '../../../../src/data/scaleUnits';
import type { FrameReadoutRow } from '../../../../src/@types/engine/frame/FrameReadoutRow';
import type { FrameReadoutCtx } from '../../../../src/@types/engine/frame/FrameReadoutCtx';
import type { Vec3 } from '../../../../packages/shared/src/@types/math/Vec3';

type FrameReadoutDispatch = Parameters<FrameReadoutRow['publish']>[1];

const bodyStates = deriveBodyStates(CONST_J2000);

function harness() {
  const { store } = createAppStore();
  const dispatch = vi.fn<(action: UnknownAction) => void>((action) => void store.dispatch(action));
  const inBandAt = (camPosMpc: Vec3): readonly string[] => {
    showKeysInBandReadoutRow.publish(
      {
        booted: true,
        camPosMpc,
        bodyStates,
        visibilityEntries: APP_VISIBILITY_REGISTRY,
        stored: store.getState(),
      } as unknown as FrameReadoutCtx,
      dispatch as unknown as FrameReadoutDispatch,
    );
    return store.getState().engine.showKeysInBand;
  };
  return { inBandAt, dispatch };
}

describe('showKeysInBandReadoutRow', () => {
  it('reports the entries whose bands reach the eye, and only when they change', () => {
    const { inBandAt, dispatch } = harness();
    inBandAt([100, 0, 0]);
    const far = inBandAt([100, 0, 0]);
    expect(dispatch).toHaveBeenCalledTimes(1);
    expect(far).toContain('survey');
    expect(far).toContain('cosmicStructure');
    expect(far).not.toContain('milkyWayStructure');
    expect(far).not.toContain('orbitTrails');
  });

  // A distance band, not the spheres' own liveness: that one is empty in gaps between spheres,
  // where the HUD's icon would pop out and back while zooming.
  it('keeps light-time spheres in band from outside the smallest one, gaps included', () => {
    const { inBandAt } = harness();
    const earth = bodyStates.get(SCENE_EARTH.id)!.positionMpc;
    const fromEarth = (mpc: number) => inBandAt([earth[0] + mpc, earth[1], earth[2]]);
    const lightSecondMpc = LIGHT_TIME_SPHERES[0]!.radiusMpc;

    for (const au of [0.1, 8, 300, 8_000]) {
      expect(fromEarth(au * SCALE_UNITS.AU_TO_MPC), `${au} AU`).toContain('lightTime');
    }
    expect(fromEarth(6_771 * SCALE_UNITS.KM_TO_MPC), 'low Earth orbit').not.toContain('lightTime');
    expect(fromEarth(1.3 * lightSecondMpc), '1.3 light-seconds').not.toContain('lightTime');
  });
});
