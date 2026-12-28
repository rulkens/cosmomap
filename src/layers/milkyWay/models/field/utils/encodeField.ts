import type { Ready } from '../../../../../@types/rendering/Ready';
import type { FieldEncodeArgs } from '../render/@types/FieldEncodeArgs';
import type { FieldRig } from '../stages/@types/FieldRig';
import type { FieldState } from '../stages/@types/FieldState';
import type { GalaxyFieldDef } from '../@types/GalaxyFieldDef';
import type { IsmMapDef } from '../ismMap/@types/IsmMapDef';
import { SPLAT_FLOATS } from '../../../splats/header/utils/packSplats';
import { buildSplatHeaderInputs } from '../../../splats/header/utils/buildSplatHeaderInputs';
import { deriveSplatFrameLanes } from '../../../splats/utils/deriveSplatFrameLanes';
import { encodeFieldFrame } from '../render/encode/encodeFieldFrame';
import { mapHiiTiers } from '../../../splats/data/hiiTiers';
import { fieldFrameTextures } from './fieldFrameTextures';
import { splatTargetOf } from '../../../splats/utils/splatTargetOf';
import { youngStarsFor } from './youngStarsFor';

/**
 * One view's field: the derived lanes and headers, the frame's bind groups, then the passes. The
 * app's compute row and the tool's frame both call it, so they draw the same picture. Reads the
 * model the last `syncField` settled on; the caller has checked
 * `fieldDrawable`, so the three volumes are baked.
 */
export function encodeField(
  encoder: GPUCommandEncoder,
  rig: FieldRig,
  state: FieldState,
  renderers: { readonly field: Ready<GalaxyFieldDef>; readonly ism: Ready<IsmMapDef> },
  args: FieldEncodeArgs,
): void {
  const { field, ism } = renderers;
  const { tuning, plan, camera, targets } = args;
  if (!state.committed) throw new Error('encodeField: the field has not synced yet');
  const { fieldPack, hiiPack, dustHeaderLanes, centralField: central } = state.committed.model;
  const splatCounts = fieldPack.counts;
  const sizeOf = (target: {
    readonly sizePx: { readonly width: number; readonly height: number };
  }): [number, number] => [target.sizePx.width, target.sizePx.height];

  const headers = buildSplatHeaderInputs({
    camera,
    frame: deriveSplatFrameLanes({
      camera,
      exposure: args.exposure,
      fade: args.fade,
      dustReachR: dustHeaderLanes.reachR,
      youngDiscFade: plan.youngDiscFade,
      render: tuning.render,
    }),
    render: tuning.render,
    model: {
      splatCounts,
      dustHeaderLanes,
      hiiCount: hiiPack.packed.length / SPLAT_FLOATS,
      // `?? 0`/`?? 1`: a preset saved before these knobs existed carries no such key.
      hiiTexture: {
        scale: tuning.field.hii.shells.textureScale ?? 0,
        contrast: tuning.field.hii.shells.textureContrast ?? 1,
      },
      youngStars: youngStarsFor(state, tuning),
      armCloudReservation: central.armCloudReservation,
      spurCloudReservation: central.spurCloudReservation,
    },
    targetSizes: {
      field: sizeOf(targets.field),
      dustMap: sizeOf(targets.dustMap),
      // Only the extras pass reads this size, and it never runs without the target.
      extras: sizeOf(targets.extras ?? targets.field),
      ...mapHiiTiers((kind) => sizeOf(splatTargetOf(targets, kind))),
    },
  });
  encodeFieldFrame(encoder, field, {
    plan,
    targets,
    ism,
    textures: fieldFrameTextures(rig, ism, targets),
    headers,
    splatCounts,
    hiiSegments: hiiPack.segments,
    dustViewWanted: tuning.render.debugViews.dust > 0,
    timestampWrites: args.timestampWrites,
  });
}
