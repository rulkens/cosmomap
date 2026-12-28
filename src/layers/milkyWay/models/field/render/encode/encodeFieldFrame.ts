import type { EncodeFn } from '../../../../../../@types/rendering/EncodeFn';
import { beginClearPass } from '../../../../../../services/gpu/lib/beginClearPass';
import type { FieldFrameEncodeArgs } from '../@types/FieldFrameEncodeArgs';
import type { GalaxyFieldDef } from '../../@types/GalaxyFieldDef';
import { HII_TIER_KINDS } from '../../../../splats/data/hiiTiers';
import { findHiiSegment } from '../../../../splats/utils/findHiiSegment';
import { splatTargetOf } from '../../../../splats/utils/splatTargetOf';
import { splatHeaderValues } from '../../../../splats/header/utils/splatHeaderValues';
import { writeUniformBuffer } from '../../../../../../utils/gpu/writeUniformBuffer';
import { FIELD_UNIFORMS } from '../../../../splats/render/uniforms/fieldUniforms';
import { drawFieldDustMap } from '../draw/drawFieldDustMap';
import { drawDustPresent } from '../../../../splats/render/draw/drawDustPresent';
import { drawDustTransmit } from '../../../../splats/render/draw/drawDustTransmit';
import { drawSplats } from '../../../../splats/render/draw/drawSplats';
import { drawHiiSplat } from '../../../../splats/render/draw/drawHiiSplat';

/**
 * One view's field passes: the five headers packed and uploaded, then exactly `plan.encodes`
 * in order. Every pass clears its own target, so a stale plan still leaves a cleared one rather
 * than last frame's content.
 */
export const encodeFieldFrame: EncodeFn<GalaxyFieldDef, [args: FieldFrameEncodeArgs]> = (
  encoder,
  field,
  {
    plan,
    targets,
    ism,
    textures,
    headers,
    splatCounts,
    hiiSegments,
    dustViewWanted,
    timestampWrites,
  },
) => {
  const { device, resources } = field;
  const upload = (buffer: GPUBuffer, header: FieldFrameEncodeArgs['headers']['field']): void =>
    writeUniformBuffer(device, buffer, FIELD_UNIFORMS, splatHeaderValues(header));
  upload(resources.splatUniforms, headers.field);
  upload(resources.hiiUniforms, headers.hii);
  const tierUbo = {
    shells: resources.shellsUniforms,
    young: resources.youngUniforms,
    dig: resources.digUniforms,
  };
  for (const kind of HII_TIER_KINDS) upload(tierUbo[kind], headers.tiers[kind]);

  const claim = timestampWrites ?? ((): undefined => undefined);
  for (const id of plan.encodes) {
    if (id === 'dustMap') {
      const dustMap = beginClearPass(
        encoder,
        'galaxy:dustMapPass',
        targets.dustMap.view,
        claim(id),
      );
      drawFieldDustMap(dustMap, field, ism, textures, splatCounts.dust);
      dustMap.end();
      // Rides this id: the transmit has no divisor, slot or composite, and must follow every map rewrite.
      const transmit = encoder.beginRenderPass({
        label: 'galaxy:dustTransmitPass',
        colorAttachments: targets.dustTransmit.layers.map((view) => ({
          view,
          loadOp: 'clear',
          storeOp: 'store',
        })),
      });
      drawDustTransmit(transmit, field, textures);
      transmit.end();
      // Beside the emission splat, not replacing it, and untimed: one timestamp pair cannot bracket two passes.
      if (targets.dustView && dustViewWanted) {
        const present = beginClearPass(encoder, 'galaxy:dustPresentPass', targets.dustView.view);
        drawDustPresent(present, field, textures);
        present.end();
      }
    } else if (id === 'field') {
      // The whole emission list, central galaxy then extras. `emission`, not the packed total:
      // the dust slice belongs to the dust map pass alone.
      const pass = beginClearPass(encoder, 'galaxy:fieldPass', targets.field.view, claim(id));
      drawSplats(pass, field, ism, textures, splatCounts.emission);
      pass.end();
    } else {
      // An HII tier or the extras, each at its own divisor: a shell is small and bright enough
      // that a coarser shared target collapses it under a texel.
      const segment = findHiiSegment(hiiSegments, `hii:${id}`);
      const pass = beginClearPass(
        encoder,
        `galaxy:hiiPass:${id}`,
        splatTargetOf(targets, id).view,
        claim(id),
      );
      drawHiiSplat(pass, field, ism, textures, {
        id,
        first: segment?.first ?? 0,
        count: segment?.count ?? 0,
      });
      pass.end();
    }
  }
};
