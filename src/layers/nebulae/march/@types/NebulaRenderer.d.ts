import type { Renderer } from '../../../../@types/rendering/Renderer';
import type { NebulaDef } from './NebulaDef';

/** The nebula march into a premultiplied radiance target; it draws with `drawNebula`. */
export type NebulaRenderer = Renderer<NebulaDef>;
