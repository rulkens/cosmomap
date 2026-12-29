import type { ContentPass } from '../../../../@types/engine/frame/ContentPass';
import type { PassGateProps } from '../../../../@types/engine/frame/PassGateProps';
import type { BodyRuntime } from '../../@types/BodyRuntime';
import { passDef } from '../../../../services/engine/frame/passDef';
import { sampledDepthBinding } from '../../../../services/engine/frame/sampledDepthBinding';
import { sceneBodyStates } from '../../../../services/engine/frame/sceneBodyStates';
import { sceneOccluderSpheres } from '../../../../services/engine/frame/sceneOccluderSpheres';
import { near0OverlayClipScale } from '../../../../services/engine/frame/near0OverlayClipScale';
import { near0OverlayVpF32 } from '../../../../services/engine/frame/near0OverlayVpF32';
import { rebaseViewProj } from '../../../../utils/camera/projection/rebaseViewProj';
import { drawPoleAxes } from '../render/draw/drawPoleAxes';
import { poleAxesOf } from '../present/poleAxesOf';
import type { poleAxisFadePlanner } from '../subsystems/poleAxisFadePlanner';

/**
 * The planet axes, additive into HDR beside the orbit trails (same NEAR0 step, same occlusion).
 */
export function poleAxesPass(
  runtime: BodyRuntime,
  planner: ReturnType<typeof poleAxisFadePlanner>,
): ContentPass<'poleAxes'> {
  const axesIn = ({ state, ctx, view }: PassGateProps<'poleAxes'>) =>
    poleAxesOf({
      states: sceneBodyStates(state, ctx),
      eyeMpc: view.camPos,
      pxPerRad: ctx.drawPxPerRad,
      viewportPx: view.viewportPx,
      fades: ctx.snapshot.plans.get(planner),
    });

  return passDef({
    name: 'pole-axes',
    fade: 'poleAxes',
    drawRenderers: () => ({ axes: runtime.poleAxisRenderer }),

    enabled: (props: PassGateProps<'poleAxes'>) => axesIn(props).length > 0,

    draw(props) {
      const { pass, view, sampledDepth, ctx, state, renderers, fade } = props;
      drawPoleAxes(pass, renderers.axes, axesIn(props), {
        vp: near0OverlayVpF32(
          rebaseViewProj(view.slab.vp, view.camPos),
          near0OverlayClipScale(view.slab.near),
        ),
        viewportPx: view.viewportPx,
        pxPerRad: ctx.drawPxPerRad,
        occluders: sceneOccluderSpheres(state, ctx),
        depth: sampledDepthBinding(sampledDepth, ctx.bodyPose, ctx.snapshot.renderTargets),
        ringStrip: runtime.ringRenderer.resources.maps.committed.get('ring'),
        fade,
      });
    },
  });
}
