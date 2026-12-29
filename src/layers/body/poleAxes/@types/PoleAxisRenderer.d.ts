import type { Renderer } from '../../../../@types/rendering/Renderer';
import type { PoleAxisDef } from './PoleAxisDef';

/** Additive screen-space lines through each body's poles; draws with `drawPoleAxes`. */
export type PoleAxisRenderer = Renderer<PoleAxisDef>;
