import { unitsOfKpc } from '../../../../../../utils/galaxy/unitsOfKpc';
import type { FieldEncodeArgs } from '../../../render/@types/FieldEncodeArgs';
import type { FieldRig } from '../../../stages/@types/FieldRig';
import { FIELD_CALIBRATION } from '../../../data/fieldCalibration';
import { encodeDustWindow } from '../../../dustWindow/utils/encodeDustWindow';
import { drawFieldDustLayer } from '../../../render/draw/drawFieldDustLayer';
import { drawLightMapLayer } from '../../../render/draw/drawLightMapLayer';
import { buildFieldHeaderInputs } from '../../../header/utils/buildFieldHeaderInputs';
import { FIELD_COMPONENT_FLOATS } from '../../../header/utils/packFieldUniforms';
import type { MapHostTuning } from '../../../host/@types/MapHostTuning';
import { deriveFieldFrameLanes } from '../../../host/utils/deriveFieldFrameLanes';
import { DEFAULT_GALAXY_FIELD_TUNING } from '../../../mixture/utils/galaxyFieldMixture';
import { encodeFieldFrame } from '../../../render/encode/encodeFieldFrame';
import { mapHiiTiers } from '../../../starFormation/data/hiiTiers';
import { fieldFrameTextures } from '../../../utils/fieldFrameTextures';
import { fieldTargetOf } from '../../../utils/fieldTargetOf';
import type { MapEncodeRenderers } from '../@types/MapEncodeRenderers';
import type { MapState } from '../../@types/MapState';
import { mapExposureOf } from '../../utils/light/mapExposureOf';
import { mapDustLayerFor } from '../../utils/mapDustLayerFor';

/** Map's knots are HII shells, textured as the default tuning's are. */
const SHELLS = DEFAULT_GALAXY_FIELD_TUNING.hii.shells;
/** The splat dust's lanes: Map places no dust clouds. */
const NO_CLOUDS = {
  noise: { tileUnits: 1, amplitude: 0, cloudOffset: 0, contrastExp: 1 },
  carve: { carve: 0, sharpness: 0.5, stretch: 1 },
  detail: 0,
};

/**
 * `encodeField`, for Map: one view's headers over the committed model, then `encodeFieldFrame`.
 * True while the camera window still has tiles to bake, so a render-on-demand caller must draw
 * another frame.
 */
export function encodeMap(
  encoder: GPUCommandEncoder,
  rig: FieldRig,
  state: MapState,
  renderers: MapEncodeRenderers,
  args: Omit<FieldEncodeArgs, 'tuning'> & { readonly tuning: MapHostTuning },
): boolean {
  const { field, ism, map } = renderers;
  const { tuning, plan, camera, targets } = args;
  if (!state.committed) throw new Error('encodeMap: Map has not synced yet');
  const { input, model } = state.committed;
  const layer = mapDustLayerFor(model, map.column);
  // Off, the layer keeps its window radius of 0.
  const windowed = tuning.render.dustWindow !== false;
  const dustLayer = windowed
    ? encodeDustWindow(
        encoder,
        map.column,
        ism,
        state.dustWindow,
        layer,
        camera.eye,
        state.ledger.tokens.get('bake:dustShape'),
      )
    : layer;
  // The lanes Map states none of go by the calibration: its draws read none of them.
  const render = { ...FIELD_CALIBRATION.render, ...tuning.render };
  const sizeOf = (target: {
    readonly sizePx: { readonly width: number; readonly height: number };
  }): [number, number] => [target.sizePx.width, target.sizePx.height];

  const headers = buildFieldHeaderInputs({
    camera,
    frame: deriveFieldFrameLanes({
      camera,
      exposure: args.exposure,
      // As a fade, so that the cut floor follows and a dimmed galaxy keeps its faint parts.
      fade: args.fade * mapExposureOf(model.brightness, camera.eye, camera.fwd),
      // The layer reaches its grid's edge.
      dustReachR: unitsOfKpc(input.galaxy.radiusKpc),
      dustEyeHeight: camera.eye[1],
      youngDiscFade: plan.youngDiscFade,
      render,
    }),
    render,
    model: {
      fieldCounts: model.halo.counts,
      dustHeaderLanes: {
        ...NO_CLOUDS,
        extinctionRgb: model.extinctionRgb,
        reachR: unitsOfKpc(input.galaxy.radiusKpc),
      },
      hiiCount: model.knots.packed.length / FIELD_COMPONENT_FLOATS,
      hiiTexture: { scale: SHELLS.textureScale ?? 0, contrast: SHELLS.textureContrast ?? 1 },
      youngStars: { contrastGamma: 1, invMeanNorm: 1 },
      armCloudReservation: null,
      spurCloudReservation: null,
    },
    targetSizes: {
      field: sizeOf(targets.field),
      dustMap: sizeOf(targets.dustMap),
      extras: sizeOf(targets.extras ?? targets.field),
      ...mapHiiTiers((kind) => sizeOf(fieldTargetOf(targets, kind))),
    },
  });
  encodeFieldFrame(
    encoder,
    field,
    {
      plan,
      targets,
      ism,
      textures: fieldFrameTextures(rig, ism, targets),
      headers,
      fieldCounts: model.halo.counts,
      hiiSegments: model.knots.segments,
      dustViewWanted: tuning.render.debugViews.dust > 0,
      timestampWrites: args.timestampWrites,
    },
    {
      draw: map.draw,
      drawDust: (pass, owner) => drawFieldDustLayer(pass, map.draw, owner, dustLayer),
      drawLight:
        model.lightMap === null
          ? null
          : (pass, owner, textures) => drawLightMapLayer(pass, map.draw, owner, textures),
    },
  );
  return windowed && state.dustWindow.pending;
}
