import { passDef } from '../passDef';
import { ORBIT_REACH_BY_REGION } from '../../../../data/bodies/orbitReachByRegion';
import {
  CULL_PX,
  HIGHLIGHTED_TRAIL_GAIN,
  TRAIL_PICK_HALF_WIDTH_CSS_PX,
} from '../../../../data/bodies/orbitTrailConstants';
import { regionRelativeDistanceMpc } from '../../../../utils/regions/regionRelativeDistanceMpc';
import { apparentSizePx } from '../../../../utils/math/apparentSizePx';
import { sceneBodyStates } from '../sceneBodyStates';
import { drawOrbitConics } from '../drawOrbitConics';
import { visibleOrbitTrails } from '../visibleOrbitTrails';
import { drawOrbitTrailPicks } from '../../../gpu/renderers/bodies/render/draw/drawOrbitTrailPicks';
import type { OrbitTrailPickRenderer } from '../../../gpu/renderers/bodies/@types/OrbitTrailPickRenderer';
import { orbitImpostorRenderers } from '../orbitImpostorRenderers';
import type { ShowKey } from '../../../../@types/animation/ShowKey';
import type { OrbitTrailImpostorRenderer } from '../../../gpu/renderers/bodies/@types/OrbitTrailImpostorRenderer';
import type { OrbitTrailRenderer } from '../../../gpu/renderers/bodies/@types/OrbitTrailRenderer';
import { encodeSelectionPick } from '../../../../utils/selection/encodeSelectionPick';
import { orbitTrailView } from '../orbitTrailView';

/**
 * Keplerian orbit trails as additive screen-space conics, drawn through NEAR0
 * because AU-to-lunar orbits sit far inside COSMO's 0.01 Mpc near plane. No pass-level `fade`:
 * each trail group carries its own show key, so one switch cannot hide another group's trails.
 * Each group's value carries its entry's distance band, so the pass is off past the foreground gate.
 */
export const orbitTrailsPass = passDef<
  ShowKey,
  { orbits: OrbitTrailRenderer | null; impostor?: OrbitTrailImpostorRenderer },
  { picks: OrbitTrailPickRenderer | null }
>({
  name: 'orbit-trails',

  drawRenderers: (state) => ({
    orbits: state.gpu.orbitTrailRenderer,
    ...orbitImpostorRenderers(state, state.gpu.orbitTrailImpostorRenderer),
  }),

  pickRenderers: (state) => ({ picks: state.gpu.orbitTrailPickRenderer }),

  enabled({ ctx, state }) {
    if (state.gpu.orbitTrailRenderer === null) return false;
    if (state.orbitTrailGroups.every((group) => group.fade(ctx) === 0)) return false;
    // Whole-layer cull: `draw`'s CULL_PX test bounded per region at the NEAREST possible distance.
    // Keyed on the eye (`drawCamPos`), NOT `cam.distance`, which measures to the orbit TARGET.
    const states = sceneBodyStates(state, ctx);
    for (const [region, reachMpc] of ORBIT_REACH_BY_REGION) {
      const nearestMpc = Math.max(
        regionRelativeDistanceMpc(ctx.drawCamPos, region, states) - reachMpc,
        0,
      );
      if (nearestMpc === 0) return true;
      const maxDiameterPx = apparentSizePx({
        diameterKpc: 2 * reachMpc * 1000,
        distanceMpc: nearestMpc,
        pxPerRad: ctx.drawPxPerRad,
      });
      if (maxDiameterPx >= CULL_PX) return true;
    }
    return false;
  },

  draw({ pass, view, sampledDepth, ctx, state, renderers: { orbits, impostor } }) {
    const { hover, select } = state.selection;
    // A ref with no pick id encodes to null, which no trail's id equals.
    const highlighted = new Set(
      [hover, select].map((ref) => encodeSelectionPick(state.selectionKindRows, ref)),
    );
    const trails = visibleOrbitTrails(state, ctx).map((trail) => {
      if (!highlighted.has(trail.pickId)) return trail;
      const [r, g, b] = trail.color;
      const gain = HIGHLIGHTED_TRAIL_GAIN;
      return { ...trail, color: [r * gain, g * gain, b * gain] as const };
    });
    drawOrbitConics(pass, orbits, trails, orbitTrailView(view, sampledDepth, ctx, state), impostor);
  },

  drawPick({ pass, view, ctx, state, renderers: { picks } }) {
    const { width, height } = ctx.canvasSize;
    drawOrbitTrailPicks(pass, picks, {
      trails: visibleOrbitTrails(state, ctx),
      at: orbitTrailView(view, null, ctx, state),
      halfWidthPx: TRAIL_PICK_HALF_WIDTH_CSS_PX * ctx.dpr,
      // The canvas's, not the view's: a pick's viewport is 1x1, which would shrink the ribbon's
      // sag and leave a curved stretch outside its own hit area.
      maxReachPx: 4 * Math.hypot(width, height),
    });
  },
});
