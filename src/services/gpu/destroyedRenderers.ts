import type { Renderer } from '../../@types/rendering/Renderer';

/**
 * Every renderer `destroyRenderer` has taken: WebGPU cannot be asked whether a texture
 * is destroyed, so a job that writes after an await asks here first.
 */
export const destroyedRenderers = new WeakSet<Renderer>();
