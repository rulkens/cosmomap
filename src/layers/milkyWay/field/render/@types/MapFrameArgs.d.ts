import type { Ready } from '../../../../../@types/rendering/Ready';
import type { MapDrawDef } from '../../mapModel/frame/@types/MapDrawDef';
import type { Resourced } from '../../../../../@types/rendering/Resourced';
import type { GalaxyFieldDef } from '../../@types/GalaxyFieldDef';
import type { FieldFrameTextures } from './FieldFrameTextures';

/** What `encodeFieldFrame` takes to draw Map's frame. Draws come as calls, so it loads none of them. */
export type MapFrameArgs = {
  readonly draw: Ready<MapDrawDef>;
  /** The dust map, in place of the cloud splats. */
  readonly drawDust: (pass: GPURenderPassEncoder, field: Resourced<GalaxyFieldDef>) => void;
  /** The smooth light from the light map; null where the model has none. */
  readonly drawLight:
    | ((
        pass: GPURenderPassEncoder,
        field: Resourced<GalaxyFieldDef>,
        textures: FieldFrameTextures,
      ) => void)
    | null;
};
