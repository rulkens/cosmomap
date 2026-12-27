import type { Ready } from '../../../../@types/rendering/Ready';
import type { FieldEncodeArgs } from '../render/@types/FieldEncodeArgs';
import type { FieldRig } from '../stages/@types/FieldRig';
import type { FieldState } from '../stages/@types/FieldState';
import type { GalaxyFieldDef } from '../@types/GalaxyFieldDef';
import type { MapViewRenderers } from '../mapModel/@types/MapViewRenderers';
import type { IsmMapDef } from '../ismMap/@types/IsmMapDef';
import { FIELD_COMPONENT_FLOATS } from '../header/utils/packFieldUniforms';
import { buildFieldHeaderInputs } from '../header/utils/buildFieldHeaderInputs';
import { deriveFieldFrameLanes } from '../host/utils/deriveFieldFrameLanes';
import { encodeFieldFrame } from '../render/encode/encodeFieldFrame';
import { mapHiiTiers } from '../starFormation/data/hiiTiers';
import { encodeDustWindow } from '../dustWindow/utils/encodeDustWindow';
import { mapExposureOf } from '../mapModel/utils/light/mapExposureOf';
import { drawnDustReach } from '../dust/utils/drawnDustReach';
import { dustLayerFor } from './dustLayerFor';
import { fieldFrameTextures } from './fieldFrameTextures';
import { fieldTargetOf } from './fieldTargetOf';
import { youngStarsFor } from './youngStarsFor';

/**
 * One view's field: the derived lanes and headers, the frame's bind groups, then the passes. The
 * app's compute row and the tool's frame both call it, so they draw the same picture. Reads the
 * model the last `syncField` settled on; the caller has checked
 * `fieldDrawable` or `mapDrawable`, so the volumes its draws bind are baked. True while the camera window still has
 * tiles to bake, so a render-on-demand caller must draw another frame.
 */
export function encodeField(
  encoder: GPUCommandEncoder,
  rig: FieldRig,
  state: FieldState,
  renderers: {
    readonly field: Ready<GalaxyFieldDef>;
    readonly ism: Ready<IsmMapDef>;
    readonly map: MapViewRenderers | null;
  },
  args: FieldEncodeArgs,
): boolean {
  const { field, ism, map } = renderers;
  const { tuning, plan, camera, targets } = args;
  if (!state.committed) throw new Error('encodeField: the field has not synced yet');
  const { fieldPack, hiiPack, dustHeaderLanes, centralField: central } = state.committed.model;
  const fieldCounts = fieldPack.counts;
  const layer = dustLayerFor(state.committed, map?.column ?? null);
  // Off, the layer keeps its window radius of 0.
  const windowed = tuning.render.dustWindow !== false;
  const dustLayer =
    layer && windowed
      ? encodeDustWindow(
          encoder,
          map!.column,
          ism,
          state.dustWindow,
          layer,
          camera.eye,
          state.ledger.tokens.get('bake:dustShape'),
        )
      : layer;
  const sizeOf = (target: {
    readonly sizePx: { readonly width: number; readonly height: number };
  }): [number, number] => [target.sizePx.width, target.sizePx.height];

  const headers = buildFieldHeaderInputs({
    camera,
    frame: deriveFieldFrameLanes({
      camera,
      exposure: args.exposure,
      // As a fade, so that the cut floor follows and a dimmed galaxy keeps its faint parts.
      fade: args.fade * mapExposureOf(state.committed.model.brightness, camera.eye, camera.fwd),
      dustReachR: drawnDustReach(dustHeaderLanes.reachR, dustLayer),
      dustLayered: dustLayer !== null,
      youngDiscFade: plan.youngDiscFade,
      render: tuning.render,
    }),
    render: tuning.render,
    model: {
      fieldCounts,
      dustHeaderLanes,
      hiiCount: hiiPack.packed.length / FIELD_COMPONENT_FLOATS,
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
      ...mapHiiTiers((kind) => sizeOf(fieldTargetOf(targets, kind))),
    },
  });
  encodeFieldFrame(encoder, field, {
    plan,
    targets,
    ism,
    textures: fieldFrameTextures(rig, ism, targets),
    headers,
    fieldCounts,
    hiiSegments: hiiPack.segments,
    dustViewWanted: tuning.render.debugViews.dust > 0,
    map: map && { draw: map.draw, dustLayer, lightMap: state.committed.model.lightMap !== null },
    timestampWrites: args.timestampWrites,
  });
  // Without a layer nothing bakes, and a stale `pending` must not hold the loop awake.
  return dustLayer !== null && windowed && state.dustWindow.pending;
}
