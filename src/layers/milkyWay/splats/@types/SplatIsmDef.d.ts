import type { RendererDef } from '../../../../@types/rendering/RendererDef';
import type { StorageBufferSpec } from '../../../../@types/rendering/resources/StorageBufferSpec';
import type { UniformBufferSpec } from '../../../../@types/rendering/resources/UniformBufferSpec';

/** What the splat draws read of an ISM map; the renderer that writes these satisfies it. */
export type SplatIsmDef = RendererDef<
  Record<never, never>,
  {
    mapGrid: UniformBufferSpec;
    dustRenorm: StorageBufferSpec;
    armCloudRenorm: StorageBufferSpec;
    spurCloudRenorm: StorageBufferSpec;
  }
>;
