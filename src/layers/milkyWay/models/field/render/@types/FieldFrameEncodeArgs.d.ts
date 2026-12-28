import type { Resourced } from '../../../../../../@types/rendering/Resourced';
import type { SplatHeaderInput } from '../../../../splats/header/@types/SplatHeaderInput';
import type { HiiTier } from '../../../../splats/@types/HiiTier';
import type { Renderer } from '../../../../../../@types/rendering/Renderer';
import type { IsmMapDef } from '../../ismMap/@types/IsmMapDef';
import type { SplatTextures } from '../../../../splats/render/@types/SplatTextures';
import type { SplatFramePlan } from '../../../../splats/@types/SplatFramePlan';
import type { SplatSliceCounts } from '../../../../splats/@types/SplatSliceCounts';
import type { SplatTargetId } from '../../../../splats/@types/SplatTargetId';
import type { SplatRenderTargets } from '../../../../splats/@types/SplatRenderTargets';
import type { HiiSegment } from '../../../../splats/@types/HiiSegment';

/** Everything one view's field encode reads that the renderer does not own. */
export type FieldFrameEncodeArgs = {
  readonly plan: SplatFramePlan;
  readonly targets: SplatRenderTargets;
  readonly ism: Resourced<IsmMapDef>;
  readonly textures: SplatTextures;
  readonly headers: {
    readonly field: SplatHeaderInput;
    readonly hii: SplatHeaderInput;
    readonly tiers: Readonly<Record<HiiTier, SplatHeaderInput>>;
  };
  readonly splatCounts: SplatSliceCounts;
  readonly hiiSegments: readonly HiiSegment[];
  /** Whether the JWST dust view's weight is above 0: the view's pass encodes only then. */
  readonly dustViewWanted: boolean;
  readonly timestampWrites?: (id: SplatTargetId) => GPURenderPassTimestampWrites | undefined;
};
