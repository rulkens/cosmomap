import type { Renderer } from '../../@types/rendering/Renderer';
import { destroyedRenderers } from './destroyedRenderers';
import { destroyReachable } from './destroyReachable';

/**
 * Destroys every GPU buffer, texture and query set reachable from `renderer.resources`
 * (`destroyReachable`). A texture shared between two renderers must live in one.
 */
export function destroyRenderer(renderer: Renderer): void {
  destroyedRenderers.add(renderer);
  destroyReachable(renderer.resources);
}
